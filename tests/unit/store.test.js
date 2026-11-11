// Baza ujęć telefonu (public/js/phone/store.js) na fake-indexeddb.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
require('fake-indexeddb/auto');

const load = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'public', 'js', 'phone', 'store.js')).href);
const meta = (id) => ({ id, name: `${id}.mp4`, mime: 'video/mp4', createdAt: Date.now(), size: 0, complete: false });

test('zapis kawałków, odczyt pliku, usunięcie ujęcia razem z kawałkami', async () => {
  const store = await load();
  await store.createTake(meta('a'));
  await store.addChunk('a', 0, new Blob([new Uint8Array(1000)]));
  await store.addChunk('a', 1, new Blob([new Uint8Array(500)]));
  await store.updateTake('a', { complete: true });
  const [t] = (await store.listTakes()).filter((x) => x.id === 'a');
  assert.equal(t.size, 1500);
  assert.equal((await store.getTakeBlob(t)).size, 1500);
  await store.deleteTake('a');
  assert.equal((await store.listTakes()).filter((x) => x.id === 'a').length, 0);
  assert.equal((await store.getTakeBlob(t)).size, 0);
});

test('przerwane nagranie zostaje odzyskane', async () => {
  const store = await load();
  await store.createTake(meta('b'));
  await store.addChunk('b', 0, new Blob([new Uint8Array(10)]));
  assert.ok((await store.recoverInterrupted()) >= 1);
  const [t] = (await store.listTakes()).filter((x) => x.id === 'b');
  assert.equal(t.complete, true);
  assert.equal(t.recovered, true);
  await store.deleteTake('b');
});

test('błąd wewnątrz transakcji jest zgłaszany, a nie połykany', async () => {
  const store = await load();
  await store.createTake(meta('c'));
  // funkcji nie da się zapisać w IndexedDB → put() rzuca DataCloneError po await w transakcji
  await assert.rejects(store.updateTake('c', { bad: () => {} }));
  await store.deleteTake('c');
});
