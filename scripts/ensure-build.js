// `npm start` runs this first: builds the front-end once if dist/ is missing.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!fs.existsSync('dist/index.html')) {
  console.log('First run: building the front-end (takes about a minute)…');
  const r = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
