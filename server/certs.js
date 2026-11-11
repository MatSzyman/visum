// Certyfikat HTTPS generowany lokalnie (iPhone udostępnia kamerę stronie tylko przez https).
// Odnawiany, gdy wygasa albo nie obejmuje aktualnych adresów IP komputera.
const fs = require('fs');
const path = require('path');
const selfsigned = require('selfsigned');
const { CERT_DIR } = require('./config');

async function loadCert(ips) {
  fs.mkdirSync(CERT_DIR, { recursive: true });
  const keyFile = path.join(CERT_DIR, 'key.pem');
  const certFile = path.join(CERT_DIR, 'cert.pem');
  const metaFile = path.join(CERT_DIR, 'meta.json');
  const want = ['127.0.0.1', ...ips].sort();
  try {
    const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    const fresh = new Date(meta.notAfter) - Date.now() > 7 * 24 * 3600e3;
    const covers = want.every((ip) => meta.ips.includes(ip));
    if (fresh && covers) {
      return { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) };
    }
  } catch {}

  const notAfter = new Date();
  notAfter.setDate(notAfter.getDate() + 365);
  const pems = await selfsigned.generate([{ name: 'commonName', value: 'iPhone Camera Remote' }], {
    keySize: 2048,
    algorithm: 'sha256',
    notAfterDate: notAfter,
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
      { name: 'extKeyUsage', serverAuth: true },
      {
        name: 'subjectAltName',
        altNames: [
          { type: 2, value: 'localhost' },
          ...want.map((ip) => ({ type: 7, ip })),
        ],
      },
    ],
  });
  fs.writeFileSync(keyFile, pems.private);
  fs.writeFileSync(certFile, pems.cert);
  fs.writeFileSync(metaFile, JSON.stringify({ ips: want, notAfter: notAfter.toISOString() }, null, 2));
  return { key: pems.private, cert: pems.cert };
}

module.exports = { loadCert };
