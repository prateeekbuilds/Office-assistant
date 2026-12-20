import { Router } from 'express';
import { db, insert, update, logActivity } from '../db.js';
import { clean, HttpError } from '../validate.js';
import { analyseGstin, validatePan, guessEntityType, GST_SCHEMES, ITR_CATEGORIES } from '../../shared/rules.js';

const r = Router();

const upper = (v) => String(v).toUpperCase().replace(/\s+/g, '');

const schema = {
  name: 'str!',
  trade_name: 'str',
  entity_type: 'str',
  pan: (v) => {
    const p = upper(v);
    if (!validatePan(p)) throw new HttpError(400, 'PAN format is invalid (expected AAAAA9999A)');
    return p;
  },
  gstin: (v) => {
    const g = upper(v);
    const a = analyseGstin(g);
    if (!a.valid) throw new HttpError(400, `GSTIN: ${a.reason}`);
    return g;
  },
  state_code: 'str',
  gst_scheme: GST_SCHEMES,
  itr_category: ITR_CATEGORIES,
  contact_person: 'str',
  phone: 'str',
  email: 'str',
  address: 'str',
  portal_user: 'str',
  retainer: 'num',
  status: ['active', 'archived'],
  notes: 'str',
};

/** Fill PAN / state / entity from GSTIN when the user left them blank. */
function derive(data) {
  if (data.gstin) {
    const a = analyseGstin(data.gstin);
    if (!data.pan) data.pan = a.pan;
    if (!data.state_code) data.state_code = a.stateCode;
  }
  if (data.pan && !data.entity_type) data.entity_type = guessEntityType(data.pan);
  return data;
}

const LIST_SQL = `
  SELECT c.*,
    (SELECT COUNT(*) FROM matters m WHERE m.client_id=c.id AND m.status!='closed') AS open_matters,
    (SELECT COUNT(*) FROM matters m WHERE m.client_id=c.id) AS total_matters,
    (SELECT COUNT(*) FROM documents d WHERE d.client_id=c.id AND d.deleted_at IS NULL) AS doc_count,
    (SELECT COALESCE(SUM(i.total),0) FROM invoices i WHERE i.client_id=c.id AND i.status!='cancelled')
    - (SELECT COALESCE(SUM(p.amount),0) FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE i.client_id=c.id AND i.status!='cancelled') AS outstanding,
    (SELECT MIN(m.due_date) FROM matters m WHERE m.client_id=c.id AND m.status!='closed' AND m.due_date IS NOT NULL) AS next_due
  FROM clients c`;

r.get('/', (req, res) => {
  const { q, status } = req.query;
  const where = [];
  const args = {};
  if (status && status !== 'all') { where.push('c.status=@status'); args.status = status; }
  if (q) {
    where.push('(c.name LIKE @q OR c.trade_name LIKE @q OR c.pan LIKE @q OR c.gstin LIKE @q OR c.phone LIKE @q OR c.contact_person LIKE @q)');
    args.q = `%${q}%`;
  }
  const sql = `${LIST_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.name COLLATE NOCASE`;
  res.json(db.prepare(sql).all(args));
});

r.get('/:id', (req, res) => {
  const c = db.prepare(`${LIST_SQL} WHERE c.id=?`).get(req.params.id);
  if (!c) throw new HttpError(404, 'Client not found');
  res.json(c);
});

r.post('/', (req, res) => {
  const data = derive(clean(req.body, schema));
  const id = insert('clients', data);
  logActivity('created', 'client', id, `Added client ${data.name}`);
  res.status(201).json(db.prepare(`${LIST_SQL} WHERE c.id=?`).get(id));
});

r.put('/:id', (req, res) => {
  const exists = db.prepare('SELECT id FROM clients WHERE id=?').get(req.params.id);
  if (!exists) throw new HttpError(404, 'Client not found');
  const data = derive(clean(req.body, schema, { partial: true }));
  update('clients', req.params.id, { ...data, updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
  res.json(db.prepare(`${LIST_SQL} WHERE c.id=?`).get(req.params.id));
});

r.delete('/:id', (req, res) => {
  const c = db.prepare('SELECT name FROM clients WHERE id=?').get(req.params.id);
  if (!c) throw new HttpError(404, 'Client not found');
  const docs = db.prepare('SELECT COUNT(*) n FROM documents WHERE client_id=?').get(req.params.id).n;
  const matters = db.prepare('SELECT COUNT(*) n FROM matters WHERE client_id=?').get(req.params.id).n;
  if ((docs || matters) && req.query.force !== '1') {
    throw new HttpError(409, `This client has ${matters} matter(s) and ${docs} document(s). Archive instead, or confirm permanent deletion.`);
  }
  db.prepare('DELETE FROM clients WHERE id=?').run(req.params.id);
  logActivity('deleted', 'client', Number(req.params.id), `Deleted client ${c.name}`);
  res.json({ ok: true });
});

export default r;
