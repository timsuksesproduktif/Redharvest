const http = require('http');
const { spawn } = require('child_process');

const PORT = Number(process.env.PORT || 5173);
const HOST = '127.0.0.1';
const server = spawn(process.execPath, ['server.js'], {
  cwd: process.cwd(),
  env: { ...process.env, HOST, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe']
});

let output = '';
server.stdout.on('data', (chunk) => {
  output += chunk.toString();
});
server.stderr.on('data', (chunk) => {
  output += chunk.toString();
});

function request(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: HOST, port: PORT, path: pathname, timeout: 3000 }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout saat request ${pathname}`));
    });
    req.on('error', reject);
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  try {
    await wait(500);
    const health = await request('/health');
    if (health.status !== 200 || !health.body.includes('RED HARVEST')) {
      throw new Error(`Health check gagal: ${health.status} ${health.body}`);
    }

    const index = await request('/');
    if (index.status !== 200 || !index.body.includes('RED HARVEST')) {
      throw new Error(`Index check gagal: ${index.status}`);
    }

    console.log('Smoke test OK: server, health endpoint, dan halaman utama berjalan.');
  } catch (error) {
    console.error(output);
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    server.kill('SIGTERM');
  }
})();
