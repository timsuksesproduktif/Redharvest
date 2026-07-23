const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 5173);
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function safeJoin(root, requestPath) {
  const decoded = decodeURIComponent(requestPath.split('?')[0]);
  const normalized = path.normalize(decoded).replace(/^([/\\])+/, '');
  const filePath = path.join(root, normalized || 'index.html');

  if (!filePath.startsWith(root)) {
    return null;
  }

  return filePath;
}

function send(res, statusCode, body, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Cache-Control': statusCode === 200 ? 'no-cache' : 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return send(res, 405, 'Method Not Allowed');
  }

  if (req.url === '/health') {
    return send(res, 200, JSON.stringify({ ok: true, app: 'RED HARVEST' }), 'application/json; charset=utf-8');
  }

  let filePath = safeJoin(ROOT, req.url);
  if (!filePath) {
    return send(res, 403, 'Forbidden');
  }

  fs.stat(filePath, (statError, stats) => {
    if (!statError && stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    fs.readFile(filePath, (readError, data) => {
      if (readError) {
        if (readError.code === 'ENOENT') {
          return fs.readFile(path.join(ROOT, 'index.html'), (fallbackError, fallbackData) => {
            if (fallbackError) return send(res, 404, 'Not Found');
            return send(res, 200, req.method === 'HEAD' ? '' : fallbackData, 'text/html; charset=utf-8');
          });
        }
        console.error(`[server] ${readError.code || 'ERR'} ${filePath}`);
        return send(res, 500, 'Internal Server Error');
      }

      const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(req.method === 'HEAD' ? '' : data);
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`RED HARVEST siap di http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
