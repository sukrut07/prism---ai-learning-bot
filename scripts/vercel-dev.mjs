// Keep the CLI's static file lookup away from the checkout. Only Vite and FastAPI
// should serve files, including when vercel dev runs without project settings.
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'prism-dev-'));
try {
  config.services.app.devCommand = 'cd "$PRISM_ROOT" && npm run dev -- --port "$PORT" --strictPort';
  // Use FastAPI directly for local routing checks without Docker. Keep the package outside the static root.
  for (const file of ['requirements.txt', '.python-version']) {
    copyFileSync(join(root, file), join(dir, file));
  }
  config.services.backend = { root: '.', framework: 'fastapi', entrypoint: 'prism_api:app' };
  writeFileSync(join(dir, 'prism_api.py'), `import os, sys
sys.path.insert(0, os.environ["PRISM_ROOT"])
from backend.main import app
`);
  writeFileSync(join(dir, 'vercel.json'), JSON.stringify(config));
  const result = spawnSync('vercel', ['dev', '--local', '--listen', '127.0.0.1:3097'], {
    cwd: dir,
    env: { ...process.env, PRISM_ROOT: root, VERCEL: '1',
      DATABASE_URL: process.env.DATABASE_URL || 'sqlite:///' + join(root, 'prism.sqlite'),
      FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3097,http://127.0.0.1:3097' },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
