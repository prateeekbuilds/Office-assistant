import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { requireAuth } from './auth.js';
import { HttpError } from './validate.js';
import { auth, core } from './routes/core.js';
import clients from './routes/clients.js';
import documents from './routes/documents.js';
import { matters, hearings, tasks, checklist, events } from './routes/matters.js';
import { invoices, payments, expenses, filings } from './routes/finance.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  // Mutating JSON requests must really be JSON (blocks simple cross-site form posts).
  app.use('/api', (req, res, next) => {
    const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const hasBody = Number(req.headers['content-length'] || 0) > 0;
    const type = req.headers['content-type'] || '';
    if (mutating && hasBody && !type.startsWith('application/json') && !type.startsWith('multipart/form-data')) {
      return res.status(415).json({ error: 'Unsupported content type' });
    }
    next();
  });

  app.use('/api/auth', auth);
  app.use('/api', requireAuth);
  app.use('/api', core);
  app.use('/api/clients', clients);
  app.use('/api/matters', matters);
  app.use('/api/events', events);
  app.use('/api/hearings', hearings);
  app.use('/api/tasks', tasks);
  app.use('/api/checklist', checklist);
  app.use('/api/documents', documents);
  app.use('/api/invoices', invoices);
  app.use('/api/payments', payments);
  app.use('/api/expenses', expenses);
  app.use('/api/filings', filings);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  if (fs.existsSync(path.join(DIST, 'index.html'))) {
    app.use(express.static(DIST, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err instanceof multer.MulterError) return res.status(400).json({ error: `Upload failed: ${err.message}` });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'That value already exists' });
    if (err?.code?.startsWith?.('SQLITE_CONSTRAINT')) return res.status(400).json({ error: 'The data conflicts with existing records' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });
  return app;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const port = Number(process.env.PORT) || 4000;
  const host = process.env.HOST || '127.0.0.1';
  createApp().listen(port, host, () => {
    console.log(`\n  NyayDesk is running  →  http://${host === '0.0.0.0' ? 'localhost' : host}:${port}\n`);
    if (!fs.existsSync(path.join(DIST, 'index.html'))) {
      console.log('  (No front-end build found. Run "npm run build", or use "npm run dev" while developing.)\n');
    }
  });
}
