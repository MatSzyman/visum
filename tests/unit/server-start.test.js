// start()/close() serwera: uruchamianie z kodu (aplikacja desktopowa), zwalnianie portu, kod QR, wstrzyknięty wybór folderu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');

// izolowany profil — certyfikat i ustawienia nie dotykają prawdziwego %APPDATA%
const APPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'kamera-start-'));
process.env.APPDATA = APPDATA;
process.env.XDG_CONFIG_HOME = APPDATA;
delete process.env.DOWNLOAD_DIR;

const { start } = require('../../server');
const { CERT_DIR, CONFIG_FILE } = require('../../server/config');
const QRCode = require('qrcode');

function request(port, pathname, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    https.request({ host: '127.0.0.1', port, path: pathname, method, headers, rejectUnauthorized: false, agent: false }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], body }));
    }).on('error', reject).end();
  });
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.listen(port, '0.0.0.0', () => s.close(() => resolve(true)));
  });
}

test('certyfikat trafia do profilu użytkownika, nie do folderu aplikacji', () => {
  assert.ok(CERT_DIR.startsWith(APPDATA), CERT_DIR);
});

test('start() i close(): serwer odpowiada, a po zamknięciu port jest wolny', async () => {
  const app = await start({ port: 0 });
  assert.ok(app.port > 0);
  assert.ok(app.info.phoneUrl.endsWith(`:${app.port}/phone`), app.info.phoneUrl);
  assert.match(app.cert, /BEGIN CERTIFICATE/);
  assert.ok(fs.existsSync(path.join(CERT_DIR, 'cert.pem')));
  const r = await request(app.port, '/info');
  assert.equal(r.status, 200);
  await app.close();
  assert.equal(await portIsFree(app.port), true);
  await app.close(); // drugie wywołanie nic nie psuje
});

test('start() odrzuca, gdy port jest zajęty (zamiast kończyć proces)', async () => {
  const a = await start({ port: 0 });
  try {
    await assert.rejects(start({ port: a.port }), (e) => e.code === 'EADDRINUSE');
  } finally {
    await a.close();
  }
});

test('GET /phone-qr.svg zwraca kod QR z adresem telefonu', async () => {
  const app = await start({ port: 0 });
  try {
    const r = await request(app.port, '/phone-qr.svg');
    assert.equal(r.status, 200);
    assert.match(r.type, /image\/svg\+xml/);
    assert.equal(r.body, await QRCode.toString(app.info.phoneUrl, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }));
  } finally {
    await app.close();
  }
});

test('wstrzyknięty pickFolder zastępuje okno systemowe', async () => {
  const chosen = fs.mkdtempSync(path.join(os.tmpdir(), 'kamera-chosen-'));
  const asked = [];
  const app = await start({ port: 0, pickFolder: async (initial) => { asked.push(initial); return chosen; }, openFolder: () => {} });
  try {
    const denied = await request(app.port, '/choose-folder', { method: 'POST' });
    assert.equal(denied.status, 403); // bez nagłówka aplikacji
    const ok = await request(app.port, '/choose-folder', { method: 'POST', headers: { 'x-kamera-zdalna': '1' } });
    assert.equal(ok.status, 200);
    assert.equal(JSON.parse(ok.body).downloadDir, chosen);
    assert.equal(asked.length, 1);
    assert.equal(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')).downloadDir, chosen);
  } finally {
    await app.close();
    fs.rmSync(chosen, { recursive: true, force: true });
  }
});

test('wstrzyknięty pickFolder zwracający null = anulowanie', async () => {
  const app = await start({ port: 0, pickFolder: async () => null });
  try {
    const r = await request(app.port, '/choose-folder', { method: 'POST', headers: { 'x-kamera-zdalna': '1' } });
    assert.equal(JSON.parse(r.body).cancelled, true);
  } finally {
    await app.close();
  }
});
