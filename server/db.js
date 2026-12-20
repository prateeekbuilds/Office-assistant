import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.NYAY_DATA_DIR ? path.resolve(process.env.NYAY_DATA_DIR) : path.join(root, 'data');
export const FILES_DIR = path.join(DATA_DIR, 'files');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');
fs.mkdirSync(FILES_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });


// Built-in SQLite (node:sqlite, Node 22.5+) — no native compile step, works on any Node version.
// Thin wrapper that adds the pragma()/transaction()/backup() helpers the rest of the app uses.
class Db {
  constructor(file) { this.raw = new DatabaseSync(file); }
  prepare(sql) { return this.raw.prepare(sql); }
  exec(sql) { return this.raw.exec(sql); }
  pragma(text, opts) {
    const rows = this.raw.prepare(`PRAGMA ${text}`).all();
    if (opts?.simple) return rows[0] ? Object.values(rows[0])[0] : undefined;
    return rows;
  }
  transaction(fn) {
    return (...args) => {
      this.raw.exec('BEGIN');
      try { const r = fn(...args); this.raw.exec('COMMIT'); return r; }
      catch (e) { try { this.raw.exec('ROLLBACK'); } catch {} throw e; }
    };
  }
  async backup(dest) { this.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); fs.copyFileSync(path.join(DATA_DIR, 'nyaydesk.db'), dest); }
}

export const db = new Db(path.join(DATA_DIR, 'nyaydesk.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const MIGRATIONS = [
  /* v1 — initial schema */
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

  CREATE TABLE clients (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    trade_name TEXT,
    entity_type TEXT,
    pan TEXT,
    gstin TEXT,
    state_code TEXT,
    gst_scheme TEXT DEFAULT 'Not registered',
    itr_category TEXT DEFAULT 'None',
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    portal_user TEXT,
    retainer REAL DEFAULT 0,
    status TEXT DEFAULT 'active',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_clients_name ON clients(name);

  CREATE TABLE matters (
    id INTEGER PRIMARY KEY,
    ref_no TEXT UNIQUE,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'GST',
    matter_type TEXT,
    forum TEXT,
    proceeding_no TEXT,
    din TEXT,
    period TEXT,
    notice_date TEXT,
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'intake',
    priority TEXT NOT NULL DEFAULT 'normal',
    tax_amount REAL DEFAULT 0,
    interest_amount REAL DEFAULT 0,
    penalty_amount REAL DEFAULT 0,
    pre_deposit REAL DEFAULT 0,
    description TEXT,
    outcome TEXT,
    closed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_matters_client ON matters(client_id);
  CREATE INDEX idx_matters_status ON matters(status);
  CREATE INDEX idx_matters_due ON matters(due_date);

  CREATE TABLE matter_events (
    id INTEGER PRIMARY KEY,
    matter_id INTEGER NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'note',
    title TEXT NOT NULL,
    body TEXT,
    event_date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_events_matter ON matter_events(matter_id);

  CREATE TABLE hearings (
    id INTEGER PRIMARY KEY,
    matter_id INTEGER NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
    hearing_date TEXT NOT NULL,
    hearing_time TEXT,
    forum TEXT,
    officer TEXT,
    mode TEXT DEFAULT 'Physical',
    purpose TEXT,
    status TEXT DEFAULT 'scheduled',
    outcome TEXT,
    next_date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_hearings_date ON hearings(hearing_date);

  CREATE TABLE tasks (
    id INTEGER PRIMARY KEY,
    matter_id INTEGER REFERENCES matters(id) ON DELETE CASCADE,
    client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due_date TEXT,
    priority TEXT DEFAULT 'normal',
    done INTEGER DEFAULT 0,
    done_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE checklist (
    id INTEGER PRIMARY KEY,
    matter_id INTEGER NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    received INTEGER DEFAULT 0,
    document_id INTEGER,
    sort INTEGER DEFAULT 0
  );

  CREATE TABLE documents (
    id INTEGER PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    matter_id INTEGER REFERENCES matters(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    original_name TEXT,
    stored_name TEXT NOT NULL,
    mime TEXT,
    size INTEGER DEFAULT 0,
    sha256 TEXT,
    category TEXT DEFAULT 'Other',
    fy TEXT,
    tags TEXT DEFAULT '',
    notes TEXT,
    uploaded_at TEXT DEFAULT (datetime('now')),
    deleted_at TEXT
  );
  CREATE INDEX idx_docs_client ON documents(client_id);
  CREATE INDEX idx_docs_matter ON documents(matter_id);
  CREATE INDEX idx_docs_hash ON documents(sha256);

  CREATE TABLE filings (
    id INTEGER PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    return_type TEXT NOT NULL,
    period TEXT NOT NULL,
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    arn TEXT,
    filed_date TEXT,
    tax_paid REAL DEFAULT 0,
    notes TEXT,
    UNIQUE(client_id, return_type, period)
  );

  CREATE TABLE invoices (
    id INTEGER PRIMARY KEY,
    number TEXT UNIQUE NOT NULL,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    matter_id INTEGER REFERENCES matters(id) ON DELETE SET NULL,
    issue_date TEXT NOT NULL,
    due_date TEXT,
    items TEXT NOT NULL DEFAULT '[]',
    tax_rate REAL DEFAULT 0,
    subtotal REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    notes TEXT,
    status TEXT DEFAULT 'sent',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE payments (
    id INTEGER PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    paid_date TEXT NOT NULL,
    mode TEXT,
    reference TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE expenses (
    id INTEGER PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    matter_id INTEGER REFERENCES matters(id) ON DELETE SET NULL,
    expense_date TEXT NOT NULL,
    kind TEXT,
    description TEXT,
    amount REAL NOT NULL,
    billable INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE activity (
    id INTEGER PRIMARY KEY,
    at TEXT DEFAULT (datetime('now')),
    action TEXT,
    entity TEXT,
    entity_id INTEGER,
    summary TEXT
  );
  `,
];

function migrate() {
  const current = db.pragma('user_version', { simple: true });
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
}
migrate();

// ---------- tiny query helpers ----------
export function insert(table, data) {
  const keys = Object.keys(data);
  if (!keys.length) return db.prepare(`INSERT INTO ${table} DEFAULT VALUES`).run().lastInsertRowid;
  const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map((k) => '@' + k).join(',')})`;
  return Number(db.prepare(sql).run(data).lastInsertRowid);
}

export function update(table, id, data) {
  const keys = Object.keys(data);
  if (!keys.length) return;
  const sql = `UPDATE ${table} SET ${keys.map((k) => `${k}=@${k}`).join(',')} WHERE id=@__id`;
  db.prepare(sql).run({ ...data, __id: id });
}

export function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get(key);
  if (!row) return fallback;
  try { return JSON.parse(row.value); } catch { return fallback; }
}

export function setSetting(key, value) {
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
    .run(key, JSON.stringify(value));
}

export function logActivity(action, entity, entityId, summary) {
  db.prepare('INSERT INTO activity(action,entity,entity_id,summary) VALUES(?,?,?,?)').run(action, entity, entityId ?? null, summary);
}

export const DEFAULT_OFFICE = {
  officeName: 'Your Law Office',
  advocateName: 'Advocate',
  enrolmentNo: '',
  address: '',
  phone: '',
  email: '',
  gstin: '',
  bankDetails: '',
  upiId: '',
  invoicePrefix: 'INV',
  defaultTaxRate: 0,
  invoiceNote: 'Payment due within 15 days of the invoice date. Thank you for your instructions.',
};
