// Odbiór ujęć wysyłanych z telefonu: zapis strumieniowy na dysk bez zmian w pliku.
const fs = require('fs');
const path = require('path');
const { VIDEO_EXT } = require('./config');
const { getDownloadDir } = require('./settings');
const { sendText } = require('./http-utils');
const { log } = require('./log');

// Tylko sama nazwa pliku wideo (bez ścieżki) i bezpieczne znaki; inaczej null.
function safeName(raw) {
  const base = path.basename(String(raw || '')).replace(/[^\w.\-]+/g, '_').slice(0, 120);
  return VIDEO_EXT.has(path.extname(base).toLowerCase()) ? base : null;
}

// „nazwa.mp4”, a gdy zajęta: „nazwa (2).mp4”, „nazwa (3).mp4”…
function uniquePath(dir, name) {
  const ext = path.extname(name), stem = name.slice(0, -ext.length);
  let p = path.join(dir, name);
  for (let i = 2; fs.existsSync(p); i++) p = path.join(dir, `${stem} (${i})${ext}`);
  return p;
}

// POST /upload?name=… — plik zapisuje się jako .part i dostaje właściwą nazwę dopiero, gdy dotrze w całości.
function handleUpload(req, res, url) {
  const name = safeName(url.searchParams.get('name'));
  if (!name) return sendText(res, 400, 'zła nazwa pliku');
  const dir = getDownloadDir();
  if (!dir) return sendText(res, 409, 'nie wybrano folderu na komputerze — wybierz go na pulpicie');
  try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { return sendText(res, 500, `folder ${dir}: ${e.message}`); }
  const target = uniquePath(dir, name);
  const part = `${target}.part`;
  const out = fs.createWriteStream(part);
  let failed = false;
  const fail = (code, msg) => {
    if (failed) return;
    failed = true;
    out.destroy();
    fs.rm(part, { force: true }, () => {});
    if (!res.headersSent) sendText(res, code, msg);
  };
  req.on('aborted', () => fail(499, 'przerwano'));
  req.on('error', (e) => fail(500, e.message));
  out.on('error', (e) => fail(500, `zapis na dysk: ${e.message}`));
  out.on('finish', () => {
    if (failed) return;
    const expected = Number(req.headers['content-length']);
    if (expected && out.bytesWritten !== expected) return fail(500, `niepełny plik (${out.bytesWritten} z ${expected} B)`);
    fs.rename(part, target, (e) => {
      if (e) return fail(500, `zapis na dysk: ${e.message}`);
      log(`pobrano ujęcie: ${target} (${(out.bytesWritten / 1048576).toFixed(1)} MB)`);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ file: path.basename(target), size: out.bytesWritten }));
    });
  });
  req.pipe(out);
}

module.exports = { safeName, uniquePath, handleUpload };
