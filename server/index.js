// iPhone Camera Remote — serwer HTTPS + sygnalizacja WebSocket.
// Uruchom: npm start   →  otwórz adres na iPhonie (Safari) i na komputerze.
const https = require('https');
const { PORT } = require('./config');
const { allIPv4, primaryIPv4 } = require('./network');
const { loadCert } = require('./certs');
const { createHandler } = require('./app');
const { attachSignaling } = require('./signaling');

function printBanner(info) {
  const line = '─'.repeat(56);
  console.log(line);
  console.log(' iPhone Camera Remote działa');
  console.log(line);
  console.log(` iPhone (Safari):  ${info.phoneUrl}`);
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

async function main() {
  const ips = allIPv4();
  const primary = (await primaryIPv4()) || ips[0] || 'localhost';
  const info = {
    phoneUrl: `https://${primary}:${PORT}/phone`,
    deskUrl: `https://localhost:${PORT}/desk`,
    otherIps: ips.filter((ip) => ip !== primary),
  };

  const server = https.createServer(await loadCert(ips), createHandler(info));
  server.requestTimeout = 0; // długie nagrania wysyłają się dłużej niż domyślne 5 min
  attachSignaling(server);

  server.listen(PORT, '0.0.0.0', () => printBanner(info));
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} jest zajęty. Zamknij inną instancję albo ustaw PORT=...`);
    else console.error(e);
    process.exit(1);
  });
}

main();
