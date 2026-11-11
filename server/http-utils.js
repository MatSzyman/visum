// Drobne pomocniki HTTP.

// Żądanie z tego samego komputera (pulpit), nie z sieci.
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress || '');

const sendJSON = (res, code, obj) =>
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(obj));

const sendText = (res, code, msg) =>
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }).end(msg);

module.exports = { isLocal, sendJSON, sendText };
