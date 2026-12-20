import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, insert, update, logActivity, FILES_DIR, TMP_DIR } from '../db.js';
import { clean, HttpError, wrap } from '../validate.js';
import { DOC_CATEGORIES, guessCategory, guessFy } from '../../shared/rules.js';

const r = Router();

const BLOCKED_EXT = new Set(['.exe', '.bat', '.cmd', '.com', '.scr', '.msi', '.sh', '.js', '.vbs', '.ps1', '.jar', '.app', '.dmg']);
const INLINE_MIME = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'text/plain']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, TMP_DIR),
    filename: (_req, _file, cb) => cb(null, crypto.randomUUID()),
  }),
  limits: { fileSize: 100 * 1024 * 1024, files: 40 },
});

const fixName = (n) => Buffer.from(n, 'latin1').toString('utf8'); // multer hands us latin1

function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(file).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}

const LIST_SQL = `
  SELECT d.*, c.name AS client_name, m.ref_no AS matter_ref, m.title AS matter_title
  FROM documents d JOIN clients c ON c.id=d.client_id LEFT JOIN matters m ON m.id=d.matter_id`;

r.get('/', (req, res) => {
  const { client_id, matter_id, category, fy, q, trash, limit } = req.query;
  const where = [trash === '1' ? 'd.deleted_at IS NOT NULL' : 'd.deleted_at IS NULL'];
  const args = {};
  if (client_id) { where.push('d.client_id=@client_id'); args.client_id = client_id; }
  if (matter_id) { where.push('d.matter_id=@matter_id'); args.matter_id = matter_id; }
  if (category && category !== 'all') { where.push('d.category=@category'); args.category = category; }
  if (fy && fy !== 'all') { where.push('d.fy=@fy'); args.fy = fy; }
  if (q) {
    where.push('(d.name LIKE @q OR d.original_name LIKE @q OR d.tags LIKE @q OR d.notes LIKE @q OR c.name LIKE @q OR m.title LIKE @q)');
    args.q = `%${q}%`;
  }
  const lim = Math.min(Number(limit) || 1000, 2000);
  res.json(db.prepare(`${LIST_SQL} WHERE ${where.join(' AND ')} ORDER BY d.uploaded_at DESC, d.id DESC LIMIT ${lim}`).all(args));
});

/** Upload one or many files. Form fields: client_id (required), matter_id, category, fy, tags, notes. */
r.post('/', upload.array('files', 40), wrap(async (req, res) => {
  const files = req.files || [];
  const cleanup = () => files.forEach((f) => fs.rm(f.path, { force: true }, () => {}));
  try {
    const clientId = Number(req.body.client_id);
    const client = db.prepare('SELECT id, name FROM clients WHERE id=?').get(clientId);
    if (!client) throw new HttpError(400, 'Choose a client for these files');
    let matterId = req.body.matter_id ? Number(req.body.matter_id) : null;
    if (matterId) {
      const m = db.prepare('SELECT client_id FROM matters WHERE id=?').get(matterId);
      if (!m || m.client_id !== clientId) throw new HttpError(400, 'Matter does not belong to this client');
    } else matterId = null;
    if (!files.length) throw new HttpError(400, 'No files received');
    if (req.body.category && !DOC_CATEGORIES.includes(req.body.category)) throw new HttpError(400, 'Unknown category');

    const dir = path.join(FILES_DIR, `c${clientId}`);
    fs.mkdirSync(dir, { recursive: true });
    const saved = [];
    for (const f of files) {
      const original = fixName(f.originalname);
      const ext = path.extname(original).toLowerCase();
      if (BLOCKED_EXT.has(ext)) throw new HttpError(400, `${original}: this file type is not allowed`);
      const safeExt = /^\.[a-z0-9]{1,8}$/.test(ext) ? ext : '';
      const storedName = `c${clientId}/${crypto.randomUUID()}${safeExt}`;
      const hash = await sha256(f.path);
      fs.renameSync(f.path, path.join(FILES_DIR, storedName));
      const dupe = db.prepare('SELECT id FROM documents WHERE client_id=? AND sha256=? AND deleted_at IS NULL').get(clientId, hash);
      const id = insert('documents', {
        client_id: clientId,
        matter_id: matterId,
        name: original,
        original_name: original,
        stored_name: storedName,
        mime: f.mimetype,
        size: f.size,
        sha256: hash,
        category: req.body.category || guessCategory(original),
        fy: req.body.fy || guessFy(original, new Date().toISOString().slice(0, 10)),
        tags: (req.body.tags || '').trim(),
        notes: (req.body.notes || '').trim() || null,
      });
      saved.push({ ...db.prepare(`${LIST_SQL} WHERE d.id=?`).get(id), duplicate_of: dupe?.id || null });
    }
    logActivity('uploaded', 'document', saved[0].id, `Uploaded ${saved.length} file(s) for ${client.name}`);
    res.status(201).json(saved);
  } catch (e) {
    cleanup();
    throw e;
  }
}));

r.get('/:id/file', (req, res) => {
  const d = db.prepare('SELECT * FROM documents WHERE id=?').get(req.params.id);
  if (!d) throw new HttpError(404, 'Document not found');
  const full = path.resolve(FILES_DIR, d.stored_name);
  if (!full.startsWith(path.resolve(FILES_DIR) + path.sep) || !fs.existsSync(full)) throw new HttpError(404, 'File is missing from disk');
  const inline = req.query.download !== '1' && INLINE_MIME.has(d.mime);
  res.setHeader('Content-Type', inline ? d.mime : 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(d.name)}`);
  fs.createReadStream(full).pipe(res);
});

r.put('/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM documents WHERE id=?').get(req.params.id);
  if (!old) throw new HttpError(404, 'Document not found');
  const data = clean(req.body, { name: 'str', category: DOC_CATEGORIES, fy: 'str', tags: 'str', notes: 'str', matter_id: 'int' }, { partial: true });
  if ('matter_id' in data && data.matter_id) {
    const m = db.prepare('SELECT client_id FROM matters WHERE id=?').get(data.matter_id);
    if (!m || m.client_id !== old.client_id) throw new HttpError(400, 'Matter does not belong to this client');
  }
  if ('name' in data && !data.name) delete data.name;
  update('documents', old.id, data);
  res.json(db.prepare(`${LIST_SQL} WHERE d.id=?`).get(old.id));
});

/** Bulk update: { ids: [..], category?, fy?, matter_id?, tags? } */
r.post('/bulk', (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) throw new HttpError(400, 'Select at least one document');
  const action = req.body.action;
  const run = db.transaction(() => {
    for (const id of ids) {
      if (action === 'trash') db.prepare("UPDATE documents SET deleted_at=datetime('now') WHERE id=?").run(id);
      else if (action === 'restore') db.prepare('UPDATE documents SET deleted_at=NULL WHERE id=?').run(id);
      else if (action === 'category') {
        if (!DOC_CATEGORIES.includes(req.body.category)) throw new HttpError(400, 'Unknown category');
        db.prepare('UPDATE documents SET category=? WHERE id=?').run(req.body.category, id);
      } else throw new HttpError(400, 'Unknown action');
    }
  });
  run();
  res.json({ ok: true, count: ids.length });
});

r.delete('/:id', (req, res) => {
  const d = db.prepare('SELECT * FROM documents WHERE id=?').get(req.params.id);
  if (!d) throw new HttpError(404, 'Document not found');
  if (req.query.purge === '1') {
    if (!d.deleted_at) throw new HttpError(409, 'Move the document to the bin first');
    const full = path.resolve(FILES_DIR, d.stored_name);
    if (full.startsWith(path.resolve(FILES_DIR) + path.sep)) fs.rmSync(full, { force: true });
    db.prepare('UPDATE checklist SET document_id=NULL WHERE document_id=?').run(d.id);
    db.prepare('DELETE FROM documents WHERE id=?').run(d.id);
  } else {
    db.prepare("UPDATE documents SET deleted_at=datetime('now') WHERE id=?").run(d.id);
    db.prepare('UPDATE checklist SET document_id=NULL WHERE document_id=?').run(d.id);
  }
  res.json({ ok: true });
});

r.post('/:id/restore', (req, res) => {
  db.prepare('UPDATE documents SET deleted_at=NULL WHERE id=?').run(req.params.id);
  res.json(db.prepare(`${LIST_SQL} WHERE d.id=?`).get(req.params.id));
});

export default r;
