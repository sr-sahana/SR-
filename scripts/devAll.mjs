import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');

const services = [
  { name: 'MAIN:5173', cwd: rootDir, args: [viteBin, '--config', 'apps/main/vite.config.js'] },
  { name: 'ADMIN:5174', cwd: rootDir, args: [viteBin, '--config', 'apps/admin/vite.config.js'] },
  { name: 'STAFF:5175', cwd: rootDir, args: [viteBin, '--config', 'apps/staff/vite.config.js'] },
  { name: 'API:5000', cwd: path.join(rootDir, 'server'), args: ['--watch', 'src/index.js'] },
];

const children = services.map((svc) => {
  const child = spawn(process.execPath, svc.args, {
    cwd: svc.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const prefix = `[${svc.name}] `;
  child.on('error', (err) => {
    console.error(`${prefix}Failed to start:`, err.message);
  });
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`${prefix}${line}`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`${prefix}${line}`);
    }
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`${prefix}Exited with code ${code}`);
    }
  });
  return child;
});

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
