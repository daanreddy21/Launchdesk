const { spawn } = require('child_process');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');
const SERVER_DIR = path.resolve(__dirname, '..');
const CLIENT_DIR = path.resolve(ROOT_DIR, 'client');

const TEST_API_PORT = '5055';
const TEST_CLIENT_PORT = '5179';
const TEST_API_URL = `http://127.0.0.1:${TEST_API_PORT}`;
const TEST_CLIENT_URL = `http://127.0.0.1:${TEST_CLIENT_PORT}`;

async function waitForUrl(url, label, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${label} at ${url}`);
}

function killTree(proc) {
  if (!proc || proc.killed) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(proc.pid), '/f', '/t'], { stdio: 'ignore' });
  } else {
    proc.kill('SIGTERM');
  }
}

async function main() {
  const serverProc = spawn('node', ['server.js'], {
    cwd: SERVER_DIR,
    env: { ...process.env, PORT: TEST_API_PORT },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProc.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
  serverProc.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

  const clientProc = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', '--port', TEST_CLIENT_PORT, '--host', '127.0.0.1'],
    {
      cwd: CLIENT_DIR,
      env: { ...process.env, VITE_API_TARGET: TEST_API_URL },
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  clientProc.stdout.on('data', (d) => process.stdout.write(`[client] ${d}`));
  clientProc.stderr.on('data', (d) => process.stderr.write(`[client] ${d}`));

  try {
    await waitForUrl(`${TEST_API_URL}/api/health`, 'Backend API');
    await waitForUrl(`${TEST_CLIENT_URL}/`, 'Vite frontend');

    const exitCode = await new Promise((resolve) => {
      const testProc = spawn('node', ['test/e2e.js'], {
        cwd: SERVER_DIR,
        env: { ...process.env, API_URL: TEST_API_URL, FRONTEND_URL: TEST_CLIENT_URL },
        stdio: 'inherit',
      });
      testProc.on('close', resolve);
    });

    if (exitCode !== 0) {
      process.exitCode = exitCode;
    }
  } finally {
    killTree(serverProc);
    killTree(clientProc);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
