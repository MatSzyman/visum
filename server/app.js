// Obsługa żądań HTTP: API + pliki strony.
const { SUGGESTED_DIR } = require('./config');
const { getDownloadDir } = require('./settings');
const { createPairing } = require('./pairing');
const { sendJSON, isLocal } = require('./http-utils');
const { serveStatic } = require('./static');
const { handleUpload } = require('./uploads');
const { createFolderHandlers } = require('./folders');
const QRCode = require('qrcode');

// POST /log — błędy i komunikaty z telefonu (na iPhonie nie ma Web Inspectora).
function handleLog(req, res) {
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
  req.on('end', () => {
    try {
      const m = JSON.parse(body);
      console.log(`[telefon ${m.level || 'log'}] ${m.msg}`);
    } catch {
      console.log('[telefon] ' + body.slice(0, 500));
    }
    res.writeHead(204).end();
  });
}

// Akcje zapisujące na dysk lub otwierające okna wymagają nagłówka aplikacji. Obca strona otwarta
// w przeglądarce nie doda go bez zgody serwera (CORS), więc nie wywoła tych akcji za plecami użytkownika.
const APP_HEADER = 'x-kamera-zdalna';

// GET /phone-qr.svg — kod QR z adresem dla iPhone'a (ciemne pola na białym, z marginesem).
async function handlePhoneQr(res, info) {
  try {
    const svg = await QRCode.toString(info.phoneUrl, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' }).end(svg);
  } catch {
    res.writeHead(500).end();
  }
}

// info: adresy do wyświetlenia na pulpicie ({ phoneUrl, deskUrl, otherIps }); może być uzupełniane po starcie.
// folderTools: opcjonalne { pickFolder, openFolder } zamiast okien systemowych.
function createHandler(info, folderTools, pairing = createPairing()) {
  const { handleChooseFolder, handleOpenFolder } = createFolderHandlers(folderTools);
  const PROTECTED = {
    '/upload': handleUpload,
    '/choose-folder': handleChooseFolder,
    '/open-folder': handleOpenFolder,
  };

  return function handle(req, res) {
    let url;
    try { url = new URL(req.url, 'https://x'); } catch { return res.writeHead(400).end(); }
    const local = isLocal(req);
    if (local && req.headers.host && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host)) return res.writeHead(403).end();
    if (!local && ['/info', '/phone-qr.svg', '/desk', '/desk.html'].includes(url.pathname)) return res.writeHead(403).end();
    if (url.pathname === '/phone-qr.svg') res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const post = req.method === 'POST';

    if (post && url.pathname === '/pair') return pairing.pair(req, res);
    if (post && !pairing.phone(req)) return res.writeHead(403).end();
    if (post && url.pathname === '/log') return handleLog(req, res);
    if (post && Object.hasOwn(PROTECTED, url.pathname)) {
      if (req.headers[APP_HEADER] !== '1') return res.writeHead(403).end();
      return PROTECTED[url.pathname](req, res, url);
    }
    if (url.pathname === '/phone-qr.svg' && info.phoneUrl) return handlePhoneQr(res, { phoneUrl: pairing.url(info.phoneUrl) });
    if (url.pathname === '/info') {
      return sendJSON(res, 200, { ...info, downloadDir: getDownloadDir(), suggestedDir: SUGGESTED_DIR });
    }
    serveStatic(req, res, url);
  };
}

module.exports = { createHandler, APP_HEADER };
