// Bezpieczeństwo serwera: pliki strony nie wychodzą poza public/, akcje na dysku wymagają nagłówka aplikacji.
const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');

// izolowany profil: żadnego zapisanego folderu, żeby /open-folder niczego nie otwierał
process.env.APPDATA = path.join(os.tmpdir(), 'kamera-unit-appdata');
process.env.XDG_CONFIG_HOME = process.env.APPDATA;
delete process.env.DOWNLOAD_DIR;

const { createHandler } = require('../../server/app');
const handle = createHandler({ phoneUrl: '', deskUrl: '', otherIps: [] });

// minimalne req/res dla handlera
function call(method, url, headers = {}) {
  return new Promise((resolve) => {
    const { Readable } = require('node:stream');
    const req = Readable.from([]);
    Object.assign(req, { method, url, headers, socket: { remoteAddress: '127.0.0.1' } });
    let status = 200, body = '';
    const res = {
      headersSent: false,
      writeHead(code) { status = code; this.headersSent = true; return this; },
      end(data) { if (data) body += data; resolve({ status, body }); return this; },
    };
    handle(req, res);
  });
}

test('pliki strony: ścieżki z .. nie wychodzą poza public/', async () => {
  for (const url of ['/../server/index.js', '/%2e%2e/server/index.js', '/..%5cserver%5cindex.js', '/%2e%2e%2fserver%2findex.js', '/../package.json']) {
    const r = await call('GET', url);
    assert.notEqual(r.status, 200, `${url} → ${r.status}`);
  }
});

test('pliki strony: zwykła strona działa', async () => {
  const r = await call('GET', '/desk');
  assert.equal(r.status, 200);
  assert.match(r.body, /<html/);
});

test('akcje na dysku bez nagłówka aplikacji → 403 (obrona przed CSRF z innych stron)', async () => {
  for (const url of ['/open-folder', '/choose-folder', '/upload?name=a.mp4']) {
    const r = await call('POST', url);
    assert.equal(r.status, 403, `${url} → ${r.status}`);
  }
});

test('z nagłówkiem aplikacji akcje działają dalej', async () => {
  const r = await call('POST', '/open-folder', { 'x-kamera-zdalna': '1' });
  assert.equal(r.status, 409); // brak wybranego folderu — ale nie 403
});
