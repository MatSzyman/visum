const { randomBytes } = require('node:crypto');
const { isLocal } = require('./http-utils');

const secret = () => randomBytes(24).toString('base64url');

function createPairing() {
  let code = secret();
  const cookie = '__Host-visum=' + secret();
  const phone = req => isLocal(req) || (!code && (req.headers.cookie || '').split(/;\s*/).includes(cookie));
  return {
    phone,
    url: base => code ? base + '#' + code : base,
    pair(req, res) {
      if (!phone(req)) {
        if (!code || req.headers['x-visum-code'] !== code) return res.writeHead(403).end();
        code = null;
        res.setHeader('Set-Cookie', cookie + '; Path=/; Secure; HttpOnly; SameSite=Strict');
      }
      res.writeHead(204).end();
    },
  };
}

module.exports = { createPairing };
