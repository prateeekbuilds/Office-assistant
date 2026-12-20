// Runs the API (with auto-restart) and the Vite dev server together.
import { spawn } from 'node:child_process';

const shell = process.platform === 'win32';
const run = (cmd, args, name) => {
  const p = spawn(cmd, args, { stdio: 'inherit', shell });
  p.on('exit', (code) => { console.log(`[${name}] exited (${code})`); process.exit(code ?? 0); });
  return p;
};
run('node', ['--watch', 'server/index.js'], 'api');
run('npx', ['vite'], 'web');
