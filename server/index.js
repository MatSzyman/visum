// Visum — serwer HTTPS + sygnalizacja WebSocket.
// Uruchom: npm start   →  otwórz adres na iPhonie (Safari) i na komputerze.
// Aplikacja desktopowa (desktop/main.js) woła start() z kodu; `node server/index.js` startuje sam.
const { createPairing } = require('./pairing');
const https = require('https');
const { PORT } = require('./config');
const { allIPv4, primaryIPv4 } = require('./network');
const { loadCert } = require('./certs');
const { createHandler } = require('./app');
const { attachSignaling } = require('./signaling');

function printBanner(info) {
  const line = '─'.repeat(56);
  console.log(line);
  console.log(' Visum działa');
  console.log(line);
  console.log(` Zeskanuj QR z pulpitu. Adres do sprawdzenia: ${info.phoneUrl}`);
  console.log(` Komputer:         ${info.deskUrl}`);
  if (info.otherIps.length) {
    console.log(` Inne adresy tego komputera: ${info.otherIps.join(', ')}`);
    console.log(' (gdyby powyższy adres nie działał na iPhonie, spróbuj innego)');
  }
  console.log(line);
  console.log(' Przy pierwszym wejściu przeglądarka ostrzeże o certyfikacie:');
  console.log(' Safari: „Pokaż szczegóły” → „odwiedź tę witrynę”.');
  console.log(' Chrome/Edge: „Zaawansowane” → „Przejdź do …”.');
  console.log(line);
}

// Startuje serwer. Zwraca { server, info, cert, port, close() }; odrzuca, gdy nie da się nasłuchiwać
// (np. EADDRINUSE) — decyzję, co z tym zrobić, podejmuje wywołujący.
//   port: domyślnie 8443 (zmiana portu = telefon traci ujęcia zapisane pod starym adresem)
//   pickFolder / openFolder: zamiast okien systemowych (Electron)
async function start({ port = PORT, pickFolder, openFolder } = {}) {
  const ips = allIPv4();
  const primary = (await primaryIPv4()) || ips[0] || 'localhost';
  const info = { phoneUrl: '', deskUrl: '', otherIps: ips.filter((ip) => ip !== primary) };

  const tls = await loadCert(ips);
  const pairing = createPairing();
  const server = https.createServer(tls, createHandler(info, { pickFolder, openFolder }, pairing));
  server.requestTimeout = 0; // długie nagrania wysyłają się dłużej niż domyślne 5 min
  const signaling = attachSignaling(server, pairing);

  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '0.0.0.0', () => { server.off('error', reject); resolve(); });
    });
  } catch (e) {
    signaling.close(); // nie zostawiaj działającego timera po nieudanym starcie
    throw e;
  }
  const actual = server.address().port; // przy port: 0 system wybiera wolny
  info.phoneUrl = `https://${primary}:${actual}/phone`;
  info.deskUrl = `https://localhost:${actual}/desk`;

  let closing = null;
  const close = () => closing || (closing = new Promise((resolve) => {
    signaling.close();
    server.close(() => resolve());
    server.closeAllConnections();
  }));
  return { server, info, get pairUrl() { return pairing.url(info.phoneUrl); }, cert: String(tls.cert), port: actual, close };
}

module.exports = { start, printBanner };

if (require.main === module) {
  start().then(({ info }) => printBanner(info)).catch((e) => {
    if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} jest zajęty. Zamknij inną instancję albo ustaw PORT=...`);
    else console.error(e);
    process.exit(1);
  });
}
