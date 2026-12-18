const http = require('http');
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const port = 8000;

http.createServer((req, res) => {
  let requestPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (requestPath === '/') requestPath = '/RHYTHM LEGENDS.HTML';

  const filePath = path.resolve(root, `.${requestPath}`);
  if (!filePath.startsWith(root)) {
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
