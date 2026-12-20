import { Router } from 'express';
import { db, insert, update, getSetting, logActivity, DEFAULT_OFFICE } from '../db.js';
import { clean, HttpError } from '../validate.js';
import { fyOf, todayIso } from '../../shared/rules.js';
import { EXPENSE_KINDS } from '../../shared/matterTypes.js';
import { FILING_STATUSES } from '../../shared/compliance.js';

export const invoices = Router();
export const payments = Router();
export const expenses = Router();
export const filings = Router();

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const INV_SQL = `
  SELECT i.*, c.name AS client_name, m.ref_no AS matter_ref, m.title AS matter_title,
    COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id=i.id),0) AS paid
  FROM invoices i JOIN clients c ON c.id=i.client_id LEFT JOIN matters m ON m.id=i.matter_id`;

/** Add parsed items + derived state (paid / partial / overdue / sent / cancelled). */
function shape(row) {
  if (!row) return row;
  const items = JSON.parse(row.items || '[]');
  const balance = round2(row.total - row.paid);
  let state = 'sent';
  if (row.status === 'cancelled') state = 'cancelled';
  else if (row.status === 'draft') state = 'draft';
  else if (balance <= 0 && row.total > 0) state = 'paid';
  else if (row.paid > 0) state = 'partial';
  if ((state === 'sent' || state === 'partial') && row.due_date && row.due_date < todayIso()) state = 'overdue';
  return { ...row, items, balance, state };
}

function totals(items, taxRate) {
  const subtotal = round2(items.reduce((s, it) => s + Number(it.amount || 0), 0));
  const tax = round2((subtotal * Number(taxRate || 0)) / 100);
  return { subtotal, tax_amount: tax, total: round2(subtotal + tax) };
}

function readItems(body) {
  const items = Array.isArray(body.items) ? body.items : [];
  const out = items
    .map((it) => ({ desc: String(it.desc || '').trim().slice(0, 300), amount: Number(it.amount) }))
    .filter((it) => it.desc && Number.isFinite(it.amount));
  if (!out.length) throw new HttpError(400, 'Add at least one line item with a description and amount');
  if (out.some((it) => it.amount < 0)) throw new HttpError(400, 'Amounts cannot be negative');
  return out;
}

function nextNumber(issueDate) {
  const office = { ...DEFAULT_OFFICE, ...(getSetting('office', {}) || {}) };
  const prefix = (office.invoicePrefix || 'INV').replace(/[^A-Za-z0-9-]/g, '');
  const fy = fyOf(issueDate).replace('-', '-');
  let n = db.prepare('SELECT COUNT(*) n FROM invoices WHERE number LIKE ?').get(`${prefix}/${fy}/%`).n + 1;
  for (;;) {
    const num = `${prefix}/${fy}/${String(n).padStart(3, '0')}`;
    if (!db.prepare('SELECT 1 FROM invoices WHERE number=?').get(num)) return num;
    n += 1;
  }
}

invoices.get('/', (req, res) => {
  const { client_id, matter_id, q } = req.query;
  const where = [];
  const args = {};
  if (client_id) { where.push('i.client_id=@client_id'); args.client_id = client_id; }
  if (matter_id) { where.push('i.matter_id=@matter_id'); args.matter_id = matter_id; }
  if (q) { where.push('(i.number LIKE @q OR c.name LIKE @q OR m.title LIKE @q)'); args.q = `%${q}%`; }
  const rows = db.prepare(`${INV_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.issue_date DESC, i.id DESC`).all(args);
  const list = rows.map(shape);
  const state = req.query.state;
  res.json(state && state !== 'all' ? list.filter((i) => i.state === state) : list);
});

invoices.get('/:id', (req, res) => {
  const row = db.prepare(`${INV_SQL} WHERE i.id=?`).get(req.params.id);
  if (!row) throw new HttpError(404, 'Invoice not found');
  const client = db.prepare('SELECT * FROM clients WHERE id=?').get(row.client_id);
  const pay = db.prepare('SELECT * FROM payments WHERE invoice_id=? ORDER BY paid_date, id').all(row.id);
  res.json({ ...shape(row), client, payments: pay });
});

invoices.post('/', (req, res) => {
  const d = clean(req.body, { client_id: 'int!', matter_id: 'int', issue_date: 'date!', due_date: 'date', tax_rate: 'num', notes: 'str', status: ['draft', 'sent'] });
  if (!db.prepare('SELECT 1 FROM clients WHERE id=?').get(d.client_id)) throw new HttpError(400, 'Unknown client');
  const items = readItems(req.body);
  const t = totals(items, d.tax_rate);
  const id = insert('invoices', { ...d, tax_rate: d.tax_rate || 0, number: nextNumber(d.issue_date), items: JSON.stringify(items), ...t });
  const inv = db.prepare('SELECT number FROM invoices WHERE id=?').get(id);
  logActivity('created', 'invoice', id, `Raised invoice ${inv.number} (₹${t.total.toLocaleString('en-IN')})`);
  res.status(201).json(shape(db.prepare(`${INV_SQL} WHERE i.id=?`).get(id)));
});

invoices.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM invoices WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Invoice not found');
  const d = clean(req.body, { matter_id: 'int', issue_date: 'date', due_date: 'date', tax_rate: 'num', notes: 'str', status: ['draft', 'sent', 'cancelled'] }, { partial: true });
  if (req.body.items) {
    const items = readItems(req.body);
    Object.assign(d, { items: JSON.stringify(items) }, totals(items, d.tax_rate ?? old.tax_rate));
  } else if ('tax_rate' in d) {
    Object.assign(d, totals(JSON.parse(old.items), d.tax_rate));
  }
  update('invoices', old.id, d);
  res.json(shape(db.prepare(`${INV_SQL} WHERE i.id=?`).get(old.id)));
});

invoices.delete('/:id', (req, res) => {
  const old = db.prepare('SELECT number FROM invoices WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Invoice not found');
  db.prepare('DELETE FROM invoices WHERE id=?').run(req.params.id);
  logActivity('deleted', 'invoice', Number(req.params.id), `Deleted invoice ${old.number}`);
  res.json({ ok: true });
});

invoices.post('/:id/payments', (req, res) => {
  const inv = db.prepare(`${INV_SQL} WHERE i.id=?`).get(req.params.id);
  if (!inv) throw new HttpError(404, 'Invoice not found');
  const d = clean(req.body, { amount: 'num!', paid_date: 'date!', mode: 'str', reference: 'str' });
  if (d.amount <= 0) throw new HttpError(400, 'Amount must be more than zero');
  if (d.amount > round2(inv.total - inv.paid) + 0.001) throw new HttpError(400, 'Payment is more than the balance due');
  const id = insert('payments', { ...d, invoice_id: inv.id });
  logActivity('payment', 'invoice', inv.id, `Received ₹${d.amount.toLocaleString('en-IN')} against ${inv.number}`);
  res.status(201).json(db.prepare('SELECT * FROM payments WHERE id=?').get(id));
});

payments.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM payments WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------- expenses / disbursements ----------------
const expSchema = { client_id: 'int!', matter_id: 'int', expense_date: 'date!', kind: EXPENSE_KINDS, description: 'str', amount: 'num!', billable: 'bool' };

expenses.get('/', (req, res) => {
  const { client_id, matter_id } = req.query;
  const where = [];
  const args = {};
  if (client_id) { where.push('e.client_id=@client_id'); args.client_id = client_id; }
  if (matter_id) { where.push('e.matter_id=@matter_id'); args.matter_id = matter_id; }
  res.json(db.prepare(`SELECT e.*, c.name AS client_name, m.ref_no FROM expenses e JOIN clients c ON c.id=e.client_id LEFT JOIN matters m ON m.id=e.matter_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.expense_date DESC, e.id DESC`).all(args));
});

expenses.post('/', (req, res) => {
  const d = clean(req.body, expSchema);
  if (d.amount < 0) throw new HttpError(400, 'Amount cannot be negative');
  if (d.matter_id) {
    const m = db.prepare('SELECT client_id FROM matters WHERE id=?').get(d.matter_id);
    if (!m || m.client_id !== d.client_id) throw new HttpError(400, 'Matter does not belong to this client');
  }
  const id = insert('expenses', d);
  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id=?').get(id));
});

expenses.put('/:id', (req, res) => {
  const d = clean(req.body, expSchema, { partial: true });
  delete d.client_id;
  update('expenses', req.params.id, d);
  res.json(db.prepare('SELECT * FROM expenses WHERE id=?').get(req.params.id));
});

expenses.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------- statutory filings (compliance tracker) ----------------
filings.get('/', (req, res) => {
  const { from, to, client_id } = req.query;
  const where = [];
  const args = {};
  if (from) { where.push('f.due_date>=@from'); args.from = from; }
  if (to) { where.push('f.due_date<=@to'); args.to = to; }
  if (client_id) { where.push('f.client_id=@client_id'); args.client_id = client_id; }
  res.json(db.prepare(`SELECT f.* FROM filings f ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).all(args));
});

filings.put('/', (req, res) => {
  const d = clean(req.body, {
    client_id: 'int!', return_type: 'str!', period: 'str!', due_date: 'date',
    status: FILING_STATUSES.map((s) => s.key), arn: 'str', filed_date: 'date', tax_paid: 'num', notes: 'str',
  });
  if (!db.prepare('SELECT 1 FROM clients WHERE id=?').get(d.client_id)) throw new HttpError(400, 'Unknown client');
  if (d.status === 'filed' && !d.filed_date) d.filed_date = todayIso();
  const keys = Object.keys(d);
  db.prepare(`INSERT INTO filings (${keys.join(',')}) VALUES (${keys.map((k) => '@' + k).join(',')})
    ON CONFLICT(client_id, return_type, period) DO UPDATE SET ${keys.filter((k) => !['client_id', 'return_type', 'period'].includes(k)).map((k) => `${k}=excluded.${k}`).join(',')}`).run(d);
  res.json(db.prepare('SELECT * FROM filings WHERE client_id=? AND return_type=? AND period=?').get(d.client_id, d.return_type, d.period));
});
