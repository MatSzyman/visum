// Adresy IP komputera, pod którymi telefon może się połączyć.
const os = require('os');
const dgram = require('dgram');

function allIPv4() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) out.push(a.address);
    }
  }
  return out;
}

// Adres interfejsu z domyślną trasą (zwykle Wi-Fi). UDP connect nie wysyła pakietów.
function primaryIPv4() {
  return new Promise((resolve) => {
    const s = dgram.createSocket('udp4');
    const done = (ip) => { try { s.close(); } catch {} resolve(ip); };
    s.on('error', () => done(null));
    try {
      s.connect(53, '8.8.8.8', () => {
        try { done(s.address().address); } catch { done(null); }
      });
    } catch { done(null); }
    setTimeout(() => done(null), 1500);
  });
}

module.exports = { allIPv4, primaryIPv4 };
