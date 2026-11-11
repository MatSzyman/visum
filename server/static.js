// Pliki strony (public/).
const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('./config');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

// krótkie adresy stron
const ALIASES = { '/': '/index.html', '/phone': '/phone.html', '/desk': '/desk.html', '/favicon.ico': '/favicon.svg' };

function serveStatic(req, res, url) {
  const p = ALIASES[url.pathname] || url.pathname;
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  // plik musi leżeć wewnątrz public/ (samo startsWith przepuściłoby np. „public-x/”)
  const rel = path.relative(PUBLIC_DIR, file);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
}

module.exports = { serveStatic };
