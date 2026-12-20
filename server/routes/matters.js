import { Router } from 'express';
import { db, insert, update, logActivity } from '../db.js';
import { clean, HttpError } from '../validate.js';
import { MATTER_STATUSES } from '../../shared/rules.js';
import { PRIORITIES, HEARING_MODES } from '../../shared/matterTypes.js';

export const matters = Router();
export const hearings = Router();
export const tasks = Router();
export const checklist = Router();
export const events = Router();

const STATUS_KEYS = MATTER_STATUSES.map((s) => s.key);
const STATUS_LABEL = Object.fromEntries(MATTER_STATUSES.map((s) => [s.key, s.label]));

const matterSchema = {
  client_id: 'int!',
  title: 'str!',
  category: ['GST', 'Income Tax', 'Other'],
  matter_type: 'str',
  forum: 'str',
  proceeding_no: 'str',
  din: 'str',
  period: 'str',
  notice_date: 'date',
  due_date: 'date',
  status: STATUS_KEYS,
  priority: PRIORITIES,
  tax_amount: 'num',
  interest_amount: 'num',
  penalty_amount: 'num',
  pre_deposit: 'num',
  description: 'str',
  outcome: 'str',
};

function nextRef() {
  const year = new Date().getFullYear();
  const row = db.prepare("SELECT COUNT(*) n FROM matters WHERE ref_no LIKE ?").get(`M-${year}-%`);
  let n = row.n + 1;
  for (;;) {
    const ref = `M-${year}-${String(n).padStart(3, '0')}`;
    if (!db.prepare('SELECT 1 FROM matters WHERE ref_no=?').get(ref)) return ref;
    n += 1;
  }
}

const LIST_SQL = `
  SELECT m.*, c.name AS client_name,
    (SELECT MIN(h.hearing_date) FROM hearings h WHERE h.matter_id=m.id AND h.status='scheduled' AND h.hearing_date>=date('now','localtime')) AS next_hearing,
    (SELECT COUNT(*) FROM checklist k WHERE k.matter_id=m.id) AS checklist_total,
    (SELECT COUNT(*) FROM checklist k WHERE k.matter_id=m.id AND k.received=1) AS checklist_done,
    (SELECT COUNT(*) FROM documents d WHERE d.matter_id=m.id AND d.deleted_at IS NULL) AS doc_count
  FROM matters m JOIN clients c ON c.id=m.client_id`;

function addEvent(matterId, kind, title, body = null, date = null) {
  insert('matter_events', { matter_id: matterId, kind, title, body, event_date: date || new Date().toISOString().slice(0, 10) });
}

matters.get('/', (req, res) => {
  const { client_id, status, category, priority, q } = req.query;
  const where = [];
  const args = {};
  if (client_id) { where.push('m.client_id=@client_id'); args.client_id = client_id; }
  if (status === 'open') where.push("m.status!='closed'");
  else if (status && status !== 'all') { where.push('m.status=@status'); args.status = status; }
  if (category && category !== 'all') { where.push('m.category=@category'); args.category = category; }
  if (priority && priority !== 'all') { where.push('m.priority=@priority'); args.priority = priority; }
  if (q) {
    where.push('(m.title LIKE @q OR m.ref_no LIKE @q OR m.proceeding_no LIKE @q OR m.din LIKE @q OR c.name LIKE @q)');
    args.q = `%${q}%`;
  }
  const sql = `${LIST_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY (m.status='closed'), (m.due_date IS NULL), m.due_date, m.id DESC`;
  res.json(db.prepare(sql).all(args));
});

matters.get('/:id', (req, res) => {
  const id = req.params.id;
  const m = db.prepare(`${LIST_SQL} WHERE m.id=?`).get(id);
  if (!m) throw new HttpError(404, 'Matter not found');
  const client = db.prepare('SELECT * FROM clients WHERE id=?').get(m.client_id);
  res.json({
    ...m,
    client,
    events: db.prepare('SELECT * FROM matter_events WHERE matter_id=? ORDER BY COALESCE(event_date, created_at) DESC, id DESC').all(id),
    hearings: db.prepare('SELECT * FROM hearings WHERE matter_id=? ORDER BY hearing_date DESC, hearing_time DESC').all(id),
    tasks: db.prepare('SELECT * FROM tasks WHERE matter_id=? ORDER BY done, (due_date IS NULL), due_date, id').all(id),
    checklist: db.prepare('SELECT * FROM checklist WHERE matter_id=? ORDER BY sort, id').all(id),
    documents: db.prepare('SELECT * FROM documents WHERE matter_id=? AND deleted_at IS NULL ORDER BY uploaded_at DESC').all(id),
    expenses: db.prepare('SELECT * FROM expenses WHERE matter_id=? ORDER BY expense_date DESC, id DESC').all(id),
    invoices: db.prepare(`SELECT i.*, COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id=i.id),0) AS paid
                          FROM invoices i WHERE i.matter_id=? ORDER BY i.issue_date DESC`).all(id),
  });
});

matters.post('/', (req, res) => {
  const data = clean(req.body, matterSchema);
  if (!db.prepare('SELECT 1 FROM clients WHERE id=?').get(data.client_id)) throw new HttpError(400, 'Unknown client');
  data.ref_no = nextRef();
  const create = db.transaction(() => {
    const id = insert('matters', data);
    addEvent(id, 'status', 'Matter opened', null);
    const items = Array.isArray(req.body.checklist) ? req.body.checklist : [];
    items.slice(0, 40).forEach((label, i) => {
      if (String(label).trim()) insert('checklist', { matter_id: id, label: String(label).trim().slice(0, 200), sort: i });
    });
    logActivity('created', 'matter', id, `Opened ${data.ref_no}: ${data.title}`);
    return id;
  });
  const id = create();
  res.status(201).json(db.prepare(`${LIST_SQL} WHERE m.id=?`).get(id));
});

matters.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM matters WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Matter not found');
  const data = clean(req.body, matterSchema, { partial: true });
  delete data.client_id; // a matter never changes hands
  const patch = { ...data, updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') };
  if (data.status && data.status !== old.status) {
    patch.closed_at = data.status === 'closed' ? new Date().toISOString().slice(0, 10) : null;
  }
  db.transaction(() => {
    update('matters', old.id, patch);
    if (data.status && data.status !== old.status) {
      addEvent(old.id, 'status', `Status: ${STATUS_LABEL[old.status]} → ${STATUS_LABEL[data.status]}`);
      logActivity('status', 'matter', old.id, `${old.ref_no} moved to ${STATUS_LABEL[data.status]}`);
    }
  })();
  res.json(db.prepare(`${LIST_SQL} WHERE m.id=?`).get(old.id));
});

matters.delete('/:id', (req, res) => {
  const m = db.prepare('SELECT ref_no, title FROM matters WHERE id=?').get(req.params.id);
  if (!m) throw new HttpError(404, 'Matter not found');
  db.prepare('DELETE FROM matters WHERE id=?').run(req.params.id);
  logActivity('deleted', 'matter', Number(req.params.id), `Deleted ${m.ref_no}: ${m.title}`);
  res.json({ ok: true });
});

matters.post('/:id/events', (req, res) => {
  if (!db.prepare('SELECT 1 FROM matters WHERE id=?').get(req.params.id)) throw new HttpError(404, 'Matter not found');
  const d = clean(req.body, {
    kind: ['note', 'filing', 'order', 'payment', 'call', 'hearing', 'status'],
    title: 'str!',
    body: 'str',
    event_date: 'date',
  });
  const id = insert('matter_events', { kind: 'note', ...d, matter_id: Number(req.params.id), event_date: d.event_date || new Date().toISOString().slice(0, 10) });
  db.prepare('UPDATE matters SET updated_at=datetime(\'now\') WHERE id=?').run(req.params.id);
  res.status(201).json(db.prepare('SELECT * FROM matter_events WHERE id=?').get(id));
});

events.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM matter_events WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------- hearings ----------------
const hearingSchema = {
  matter_id: 'int!',
  hearing_date: 'date!',
  hearing_time: 'str',
  forum: 'str',
  officer: 'str',
  mode: HEARING_MODES,
  purpose: 'str',
  status: ['scheduled', 'held', 'adjourned', 'cancelled'],
  outcome: 'str',
  next_date: 'date',
};

const HEARING_SQL = `
  SELECT h.*, m.title AS matter_title, m.ref_no, m.client_id, c.name AS client_name, m.category
  FROM hearings h JOIN matters m ON m.id=h.matter_id JOIN clients c ON c.id=m.client_id`;

hearings.get('/', (req, res) => {
  const { from, to, matter_id, client_id, status } = req.query;
  const where = [];
  const args = {};
  if (from) { where.push('h.hearing_date>=@from'); args.from = from; }
  if (to) { where.push('h.hearing_date<=@to'); args.to = to; }
  if (matter_id) { where.push('h.matter_id=@matter_id'); args.matter_id = matter_id; }
  if (client_id) { where.push('m.client_id=@client_id'); args.client_id = client_id; }
  if (status && status !== 'all') { where.push('h.status=@status'); args.status = status; }
  res.json(db.prepare(`${HEARING_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY h.hearing_date, COALESCE(h.hearing_time,'99:99')`).all(args));
});

hearings.post('/', (req, res) => {
  const data = clean(req.body, hearingSchema);
  const m = db.prepare('SELECT ref_no, forum FROM matters WHERE id=?').get(data.matter_id);
  if (!m) throw new HttpError(400, 'Unknown matter');
  if (!data.forum) data.forum = m.forum;
  const id = insert('hearings', data);
  addEvent(data.matter_id, 'hearing', `Hearing scheduled for ${data.hearing_date}`, data.purpose);
  logActivity('created', 'hearing', id, `Hearing for ${m.ref_no} on ${data.hearing_date}`);
  res.status(201).json(db.prepare(`${HEARING_SQL} WHERE h.id=?`).get(id));
});

hearings.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM hearings WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Hearing not found');
  const data = clean(req.body, hearingSchema, { partial: true });
  delete data.matter_id;
  update('hearings', old.id, data);
  if (data.status && data.status !== old.status && ['held', 'adjourned', 'cancelled'].includes(data.status)) {
    const label = { held: 'Hearing held', adjourned: 'Hearing adjourned', cancelled: 'Hearing cancelled' }[data.status];
    const next = data.next_date ? ` — next date ${data.next_date}` : '';
    addEvent(old.matter_id, 'hearing', `${label} (${old.hearing_date})${next}`, data.outcome || null);
  }
  res.json(db.prepare(`${HEARING_SQL} WHERE h.id=?`).get(old.id));
});

hearings.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM hearings WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------- tasks ----------------
const taskSchema = {
  matter_id: 'int',
  client_id: 'int',
  title: 'str!',
  due_date: 'date',
  priority: PRIORITIES,
  done: 'bool',
};
const TASK_SQL = `
  SELECT t.*, m.ref_no, m.title AS matter_title, COALESCE(c.name, c2.name) AS client_name
  FROM tasks t LEFT JOIN matters m ON m.id=t.matter_id
  LEFT JOIN clients c ON c.id=t.client_id LEFT JOIN clients c2 ON c2.id=m.client_id`;

tasks.get('/', (req, res) => {
  const { matter_id, client_id, open } = req.query;
  const where = [];
  const args = {};
  if (matter_id) { where.push('t.matter_id=@matter_id'); args.matter_id = matter_id; }
  if (client_id) { where.push('(t.client_id=@client_id OR m.client_id=@client_id)'); args.client_id = client_id; }
  if (open === '1') where.push('t.done=0');
  res.json(db.prepare(`${TASK_SQL} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.done, (t.due_date IS NULL), t.due_date, t.id`).all(args));
});

tasks.post('/', (req, res) => {
  const data = clean(req.body, taskSchema);
  const id = insert('tasks', data);
  res.status(201).json(db.prepare(`${TASK_SQL} WHERE t.id=?`).get(id));
});

tasks.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Task not found');
  const data = clean(req.body, taskSchema, { partial: true });
  if ('done' in data) data.done_at = data.done ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
  update('tasks', old.id, data);
  res.json(db.prepare(`${TASK_SQL} WHERE t.id=?`).get(old.id));
});

tasks.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------- checklist ----------------
checklist.post('/', (req, res) => {
  const d = clean(req.body, { matter_id: 'int!', label: 'str!' });
  if (!db.prepare('SELECT 1 FROM matters WHERE id=?').get(d.matter_id)) throw new HttpError(400, 'Unknown matter');
  const sort = db.prepare('SELECT COALESCE(MAX(sort),0)+1 n FROM checklist WHERE matter_id=?').get(d.matter_id).n;
  const id = insert('checklist', { ...d, sort });
  res.status(201).json(db.prepare('SELECT * FROM checklist WHERE id=?').get(id));
});

checklist.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM checklist WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Item not found');
  const d = clean(req.body, { label: 'str', received: 'bool', document_id: 'int' }, { partial: true });
  if (d.document_id) {
    const doc = db.prepare('SELECT matter_id, client_id FROM documents WHERE id=?').get(d.document_id);
    const m = db.prepare('SELECT client_id FROM matters WHERE id=?').get(old.matter_id);
    if (!doc || doc.client_id !== m.client_id) throw new HttpError(400, 'Document belongs to a different client');
    d.received = 1; // linking a file means it has been received
  }
  update('checklist', old.id, d);
  res.json(db.prepare('SELECT * FROM checklist WHERE id=?').get(old.id));
});

checklist.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM checklist WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
