// Testy jednostkowe zapisu pobranych ujęć (node --test).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { safeName, uniquePath } = require('../../server/uploads');

test('safeName: zwykła nazwa ujęcia przechodzi bez zmian', () => {
  assert.equal(safeName('ujecie_2026-11-11_22-50-40.mp4'), 'ujecie_2026-11-11_22-50-40.mp4');
});

test('safeName: wycina ścieżkę (brak wyjścia poza folder)', () => {
  assert.equal(safeName('../../evil.mp4'), 'evil.mp4');
  assert.equal(safeName('C:\\Windows\\evil.mp4'), 'evil.mp4');
});

test('safeName: tylko pliki wideo', () => {
  assert.equal(safeName('a.exe'), null);
  assert.equal(safeName('x.mp4.part'), null);
  assert.equal(safeName('.mp4'), null);
  assert.equal(safeName(''), null);
  assert.equal(safeName(null), null);
});

test('safeName: niebezpieczne znaki zamienia na _', () => {
  assert.equal(safeName('a b?c.mov'), 'a_b_c.mov');
});

test('uniquePath: nie nadpisuje istniejących plików', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kamera-unit-'));
  try {
    assert.equal(uniquePath(dir, 'a.mp4'), path.join(dir, 'a.mp4'));
    fs.writeFileSync(path.join(dir, 'a.mp4'), 'x');
    assert.equal(uniquePath(dir, 'a.mp4'), path.join(dir, 'a (2).mp4'));
    fs.writeFileSync(path.join(dir, 'a (2).mp4'), 'x');
    assert.equal(uniquePath(dir, 'a.mp4'), path.join(dir, 'a (3).mp4'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
