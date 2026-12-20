import { Router } from 'express';
import fs from 'node:fs';
import { db, getSetting, setSetting, logActivity, DEFAULT_OFFICE, FILES_DIR } from '../db.js';
import { clean, HttpError } from '../validate.js';
import {
  hashPassword, verifyPassword, setSessionCookie, clearSessionCookie,
  readSession, parseCookies, COOKIE, loginGuard, loginFailed, loginOk,
} from '../auth.js';
import { todayIso, addDays } from '../../shared/rules.js';
import { dueInMonth, filingKey } from '../../shared/compliance.js';
import { seedDemo } from '../seed.js';

export const auth = Router();
export const core = Router();

const office = () => ({ ...DEFAULT_OFFICE, ...(getSetting('office', {}) || {}) });

// ---------------- auth ----------------
auth.get('/status', (req, res) => {
  const needsSetup = db.prepare('SELECT COUNT(*) n FROM users').get().n === 0;
  const user = readSession(parseCookies(req.headers.cookie)[COOKIE]);
  res.json({ needsSetup, user, officeName: office().officeName });
});

auth.post('/setup', (req, res) => {
  if (db.prepare('SELECT COUNT(*) n FROM users').get().n > 0) throw new HttpError(403, 'Setup is already complete');
  const d = clean(req.body, { name: 'str!', username: 'str!', password: 'str!', officeName: 'str', enrolmentNo: 'str' });
  if (d.password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
  const info = db.prepare('INSERT INTO users(username,name,password_hash) VALUES(?,?,?)')
    .run(d.username.toLowerCase(), d.name, hashPassword(d.password));
  setSetting('office', { ...DEFAULT_OFFICE, advocateName: d.name, officeName: d.officeName || `${d.name} & Associates`, enrolmentNo: d.enrolmentNo || '' });
  if (req.body.demo) seedDemo();
  setSessionCookie(res, Number(info.lastInsertRowid));
  res.status(201).json({ ok: true });
});

auth.post('/login', (req, res) => {
  const wait = loginGuard(req.ip);
  if (wait) throw new HttpError(429, `Too many attempts. Try again in ${wait}s.`);
  const { username = '', password = '' } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(String(username).toLowerCase().trim());
  if (!u || !verifyPassword(String(password), u.password_hash)) {
    loginFailed(req.ip);
    throw new HttpError(401, 'Incorrect username or password');
  }
  loginOk(req.ip);
  setSessionCookie(res, u.id);
  res.json({ ok: true, user: { id: u.id, username: u.username, name: u.name } });
});

auth.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

auth.post('/password', (req, res) => {
  const user = readSession(parseCookies(req.headers.cookie)[COOKIE]);
  if (!user) throw new HttpError(401, 'Please sign in');
  const { current = '', next = '' } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(user.id);
  if (!verifyPassword(String(current), u.password_hash)) throw new HttpError(400, 'Current password is incorrect');
  if (String(next).length < 8) throw new HttpError(400, 'New password must be at least 8 characters');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(String(next)), u.id);
  res.json({ ok: true });
});

// ---------------- settings ----------------
core.get('/settings', (_req, res) => res.json(office()));

core.put('/settings', (req, res) => {
  const d = clean(req.body, {
    officeName: 'str!', advocateName: 'str', enrolmentNo: 'str', address: 'str', phone: 'str', email: 'str',
    gstin: 'str', bankDetails: 'str', upiId: 'str', invoicePrefix: 'str', defaultTaxRate: 'num', invoiceNote: 'str',
  }, { partial: true });
  setSetting('office', { ...office(), ...d });
  res.json(office());
});

// ---------------- dashboard ----------------
core.get('/dashboard', (_req, res) => {
  const today = todayIso();
  const in7 = addDays(today, 7);
  const in14 = addDays(today, 14);
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);

  const outstanding = one(`
    SELECT COALESCE(SUM(i.total),0) - COALESCE((SELECT SUM(p.amount) FROM payments p JOIN invoices i2 ON i2.id=p.invoice_id WHERE i2.status!='cancelled'),0) AS v
    FROM invoices i WHERE i.status!='cancelled'`).v;
  const monthStart = today.slice(0, 8) + '01';
  const collected = one('SELECT COALESCE(SUM(amount),0) v FROM payments WHERE paid_date>=?', monthStart).v;

  const hearingSql = `SELECT h.*, m.title AS matter_title, m.ref_no, m.client_id, c.name AS client_name
    FROM hearings h JOIN matters m ON m.id=h.matter_id JOIN clients c ON c.id=m.client_id`;

  // statutory compliance still pending (last month, this month, next month)
  const now = new Date();
  const months = [-1, 0, 1].map((o) => new Date(now.getFullYear(), now.getMonth() + o, 1));
  const stored = new Map(all('SELECT * FROM filings').map((f) => [filingKey(f.client_id, f.return_type, f.period), f]));
  const compliance = [];
  const activeClients = all("SELECT * FROM clients WHERE status='active'");
  for (const c of activeClients) {
    for (const d of months) {
      for (const it of dueInMonth(c, d.getFullYear(), d.getMonth() + 1)) {
        const f = stored.get(filingKey(c.id, it.type, it.period));
        if (f?.status === 'filed') continue;
        if (it.due < addDays(today, -30) || it.due > in14) continue;
        compliance.push({ client_id: c.id, client_name: c.name, ...it, status: f?.status || 'pending' });
      }
    }
  }
  compliance.sort((a, b) => a.due.localeCompare(b.due));

  const months6 = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months6.push({
      month: key,
      billed: one("SELECT COALESCE(SUM(total),0) v FROM invoices WHERE status!='cancelled' AND substr(issue_date,1,7)=?", key).v,
      collected: one('SELECT COALESCE(SUM(amount),0) v FROM payments WHERE substr(paid_date,1,7)=?', key).v,
    });
  }

  res.json({
    today,
    counts: {
      open_matters: one("SELECT COUNT(*) n FROM matters WHERE status!='closed'").n,
      active_clients: activeClients.length,
      hearings_week: one("SELECT COUNT(*) n FROM hearings WHERE status='scheduled' AND hearing_date BETWEEN ? AND ?", today, in7).n,
      critical: one("SELECT COUNT(*) n FROM matters WHERE status!='closed' AND due_date IS NOT NULL AND due_date<=?", in7).n,
      outstanding,
      collected_month: collected,
      documents: one('SELECT COUNT(*) n FROM documents WHERE deleted_at IS NULL').n,
    },
    hearings: all(`${hearingSql} WHERE h.status='scheduled' AND h.hearing_date BETWEEN ? AND ? ORDER BY h.hearing_date, COALESCE(h.hearing_time,'99:99') LIMIT 8`, today, in14),
    deadlines: all(`SELECT m.id, m.ref_no, m.title, m.due_date, m.priority, m.status, m.category, c.name AS client_name
      FROM matters m JOIN clients c ON c.id=m.client_id
      WHERE m.status!='closed' AND m.due_date IS NOT NULL AND m.due_date<=?
      ORDER BY m.due_date LIMIT 8`, addDays(today, 30)),
    tasks: all(`SELECT t.*, m.ref_no, COALESCE(c.name, c2.name) AS client_name FROM tasks t
      LEFT JOIN matters m ON m.id=t.matter_id LEFT JOIN clients c ON c.id=t.client_id LEFT JOIN clients c2 ON c2.id=m.client_id
      WHERE t.done=0 AND t.due_date IS NOT NULL AND t.due_date<=? ORDER BY t.due_date LIMIT 8`, in14),
    pipeline: all('SELECT status, COUNT(*) n FROM matters GROUP BY status'),
    compliance: compliance.slice(0, 8),
    recent_documents: all(`SELECT d.id, d.name, d.category, d.size, d.uploaded_at, d.client_id, c.name AS client_name
      FROM documents d JOIN clients c ON c.id=d.client_id WHERE d.deleted_at IS NULL ORDER BY d.uploaded_at DESC, d.id DESC LIMIT 6`),
    activity: all('SELECT * FROM activity ORDER BY id DESC LIMIT 10'),
    fees: months6,
  });
});

// ---------------- global search ----------------
core.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ clients: [], matters: [], documents: [], invoices: [] });
  const like = `%${q.replace(/[%_]/g, '')}%`;
  res.json({
    clients: db.prepare('SELECT id, name, pan, gstin FROM clients WHERE name LIKE @l OR trade_name LIKE @l OR pan LIKE @l OR gstin LIKE @l OR phone LIKE @l LIMIT 6').all({ l: like }),
    matters: db.prepare(`SELECT m.id, m.ref_no, m.title, m.status, c.name AS client_name FROM matters m JOIN clients c ON c.id=m.client_id
      WHERE m.title LIKE @l OR m.ref_no LIKE @l OR m.proceeding_no LIKE @l OR m.din LIKE @l LIMIT 6`).all({ l: like }),
    documents: db.prepare(`SELECT d.id, d.name, d.category, d.client_id, c.name AS client_name FROM documents d JOIN clients c ON c.id=d.client_id
      WHERE d.deleted_at IS NULL AND (d.name LIKE @l OR d.tags LIKE @l OR d.notes LIKE @l) LIMIT 6`).all({ l: like }),
    invoices: db.prepare(`SELECT i.id, i.number, i.total, c.name AS client_name FROM invoices i JOIN clients c ON c.id=i.client_id
      WHERE i.number LIKE @l OR c.name LIKE @l LIMIT 5`).all({ l: like }),
  });
});

core.get('/activity', (_req, res) => {
  res.json(db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 100').all());
});

// ---------------- backup & demo data ----------------
const TABLES = ['clients', 'matters', 'matter_events', 'hearings', 'tasks', 'checklist', 'documents', 'filings', 'invoices', 'payments', 'expenses', 'activity'];

core.get('/backup/export', (_req, res) => {
  const dump = { app: 'NyayDesk', exportedAt: new Date().toISOString(), office: office() };
  for (const t of TABLES) dump[t] = db.prepare(`SELECT * FROM ${t}`).all();
  res.setHeader('Content-Disposition', `attachment; filename="nyaydesk-backup-${todayIso()}.json"`);
  res.json(dump);
});

core.post('/demo/load', (_req, res) => {
  if (db.prepare('SELECT COUNT(*) n FROM clients').get().n > 0) throw new HttpError(409, 'Demo data can only be loaded into an empty workspace');
  seedDemo();
  res.json({ ok: true });
});

core.post('/demo/wipe', (req, res) => {
  if (req.body?.confirm !== 'DELETE') throw new HttpError(400, 'Type DELETE to confirm');
  db.transaction(() => {
    for (const t of ['payments', 'invoices', 'expenses', 'filings', 'checklist', 'tasks', 'hearings', 'matter_events', 'documents', 'matters', 'clients', 'activity']) {
      db.prepare(`DELETE FROM ${t}`).run();
    }
  })();
  fs.rmSync(FILES_DIR, { recursive: true, force: true });
  fs.mkdirSync(FILES_DIR, { recursive: true });
  logActivity('wiped', 'workspace', null, 'All client data removed');
  res.json({ ok: true });
});
