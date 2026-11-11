// Obsługa żądań HTTP: API + pliki strony.
const { SUGGESTED_DIR } = require('./config');
const { getDownloadDir } = require('./settings');
const { sendJSON } = require('./http-utils');
const { serveStatic } = require('./static');
const { handleUpload } = require('./uploads');
const { handleChooseFolder, handleOpenFolder } = require('./folders');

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
const PROTECTED = {
  '/upload': handleUpload,
  '/choose-folder': handleChooseFolder,
  '/open-folder': handleOpenFolder,
};

// info: adresy do wyświetlenia na pulpicie ({ phoneUrl, deskUrl, otherIps })
function createHandler(info) {
  return function handle(req, res) {
    const url = new URL(req.url, 'https://x');
    const post = req.method === 'POST';

    if (post && url.pathname === '/log') return handleLog(req, res);
    if (post && PROTECTED[url.pathname]) {
      if (req.headers[APP_HEADER] !== '1') return res.writeHead(403).end();
      return PROTECTED[url.pathname](req, res, url);
    }
    if (url.pathname === '/info') {
      return sendJSON(res, 200, { ...info, downloadDir: getDownloadDir(), suggestedDir: SUGGESTED_DIR });
    }
    serveStatic(req, res, url);
  };
}

module.exports = { createHandler, APP_HEADER };
