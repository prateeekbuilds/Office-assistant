// Copies the whole data folder (database + uploaded files) into backups/<timestamp>/
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, db } from '../server/db.js';

const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
const dest = path.resolve('backups', stamp);
fs.mkdirSync(dest, { recursive: true });
await db.backup(path.join(dest, 'nyaydesk.db'));           // consistent snapshot, even while the app is running
fs.cpSync(path.join(DATA_DIR, 'files'), path.join(dest, 'files'), { recursive: true });
console.log(`Backup written to ${dest}`);
