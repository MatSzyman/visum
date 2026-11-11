// Przechowywanie ujęć na telefonie (IndexedDB).
// Każde ujęcie: metadane w "takes", kawałki nagrania w "chunks" (klucz [takeId, seq]).
// Kawałki zapisują się w trakcie nagrywania, więc przerwane nagranie da się odzyskać.

const DB_NAME = 'camera-remote';
const DB_VERSION = 1;
let dbPromise = null;

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('takes')) d.createObjectStore('takes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('chunks')) d.createObjectStore('chunks');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

// Transakcja: fn(t) może być async. Błąd w fn przerywa transakcję i odrzuca wynik
// (wcześniej był połykany, a wywołujący dostawał „sukces”).
function tx(stores, mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction(stores, mode);
        let result, failure = null;
        t.oncomplete = () => (failure ? reject(failure) : resolve(result));
        t.onerror = () => reject(failure || t.error);
        t.onabort = () => reject(failure || t.error || new Error('transaction aborted'));
        // fn wywołane od razu (synchronicznie), żeby transakcja na pewno była jeszcze aktywna
        let run;
        try { run = Promise.resolve(fn(t)); } catch (e) { run = Promise.reject(e); }
        run.then((r) => { result = r; }, (e) => {
          failure = e;
          try { t.abort(); } catch { /* transakcja już zakończona — oncomplete odrzuci */ }
        });
      })
  );
}

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const range = (id) => IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);

export function createTake(meta) {
  return tx(['takes'], 'readwrite', (t) => { t.objectStore('takes').put(meta); });
}

export function addChunk(takeId, seq, blob) {
  return tx(['chunks', 'takes'], 'readwrite', async (t) => {
    t.objectStore('chunks').put(blob, [takeId, seq]);
    const takes = t.objectStore('takes');
    const meta = await reqP(takes.get(takeId));
    if (meta) {
      meta.size = (meta.size || 0) + blob.size;
      meta.chunks = seq + 1;
      meta.updatedAt = Date.now();
      takes.put(meta);
    }
  });
}

export function updateTake(id, patch) {
  return tx(['takes'], 'readwrite', async (t) => {
    const s = t.objectStore('takes');
    const meta = await reqP(s.get(id));
    if (meta) s.put(Object.assign(meta, patch));
  });
}

export function listTakes() {
  return tx(['takes'], 'readonly', (t) => reqP(t.objectStore('takes').getAll())).then((all) =>
    all.sort((a, b) => a.createdAt - b.createdAt)
  );
}

export function getTakeBlob(meta) {
  return tx(['chunks'], 'readonly', (t) => reqP(t.objectStore('chunks').getAll(range(meta.id)))).then(
    (chunks) => new Blob(chunks, { type: meta.mime })
  );
}

export function deleteTake(id) {
  return tx(['takes', 'chunks'], 'readwrite', (t) => {
    t.objectStore('takes').delete(id);
    t.objectStore('chunks').delete(range(id));
  });
}

// Ujęcia, których nagrywanie przerwano (np. przeładowanie strony) — oznacz jako odzyskane.
export async function recoverInterrupted() {
  const all = await listTakes();
  const broken = all.filter((t) => !t.complete);
  for (const t of broken) {
    await updateTake(t.id, {
      complete: true,
      recovered: true,
      durationMs: t.durationMs || (t.updatedAt ? t.updatedAt - t.createdAt : 0),
    });
  }
  return broken.length;
}
