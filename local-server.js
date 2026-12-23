const http = require('http');
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const port = 8000;

http.createServer((req, res) => {
  let requestPath;
  try {
    requestPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    return res.writeHead(400).end();
  }
  if (requestPath.includes('\0')) return res.writeHead(400).end();
  if (requestPath === '/') requestPath = '/RHYTHM LEGENDS.HTML';

  const filePath = path.resolve(root, `.${requestPath}`);
  if (!filePath.startsWith(root + path.sep) || path.relative(root,filePath).split(path.sep).some(part => part.startsWith('.'))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const type = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.webmanifest': 'application/manifest+json',
      '.opus': 'audio/ogg',
      '.ogg': 'audio/ogg',
      '.mp3': 'audio/mpeg',
      '.md': 'text/markdown; charset=utf-8'
    }[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`Rhythm Legends server: http://127.0.0.1:${port}/`);
});
