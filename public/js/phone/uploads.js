// Wysyłanie ujęć na komputer: zwykły HTTPS POST do serwera, który zapisuje plik na dysku.
// Pliki idą po kolei; postęp trafia na pulpit wiadomościami 'upload'.
import { S } from './state.js';
import { log, warn } from './log.js';
import * as store from './store.js';
import { APP_HEADERS } from '../shared/api.js';
import { updateSummary } from './status.js';
import { refreshTakes } from './takes.js';

const queue = [];
let uploading = false;

export function enqueueUploads(ids) {
  for (const id of ids || []) if (!queue.includes(id)) queue.push(id);
  pump();
}

async function pump() {
  if (uploading) return;
  uploading = true;
  try {
    while (queue.length) {
      const id = queue.shift();
      const t = S.takes.find((x) => x.id === id);
      if (!t) continue;
      const report = (m) => {
        S.uploadPct = m.pct ?? null;
        updateSummary();
        S.signal?.send({ type: 'upload', id, ...m });
      };
      try {
        report({ pct: 0 });
        const file = S.files.get(id) || new File([await store.getTakeBlob(t)], t.name, { type: t.mime.split(';')[0] });
        const res = await uploadFile(file, t.name, (pct) => report({ pct }));
        await store.updateTake(id, { downloaded: true, downloadedAs: res.file });
        report({ done: true, file: res.file });
        log('info', `ujęcie ${t.name} jest na komputerze jako ${res.file}`);
      } catch (e) {
        report({ error: e.message });
        warn(`Nie udało się wysłać ${t.name} na komputer: ${e.message}`);
      }
      await refreshTakes();
    }
  } finally {
    uploading = false;
  }
}

// XMLHttpRequest, bo fetch() nie podaje postępu wysyłania
function uploadFile(file, name, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/upload?name=${encodeURIComponent(name)}`);
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    for (const [k, v] of Object.entries(APP_HEADERS)) x.setRequestHeader(k, v);
    let last = 0;
    x.upload.onprogress = (e) => {
      if (!e.lengthComputable || Date.now() - last < 300) return;
      last = Date.now();
      onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    x.onload = () => {
      if (x.status !== 200) return reject(new Error(`serwer: ${x.status} ${x.responseText}`));
      try { resolve(JSON.parse(x.responseText)); } catch { reject(new Error('zła odpowiedź serwera')); }
    };
    x.onerror = () => reject(new Error('błąd sieci (czy Safari było na wierzchu?)'));
    x.onabort = () => reject(new Error('przerwano'));
    x.send(file);
  });
}
