// Każdy import w kodzie przeglądarki (public/js) musi wskazywać istniejący plik i istniejący eksport.
// Literówka w nazwie importu wyłącza całą stronę w Safari, a składniowo plik jest poprawny.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..', 'public');

// adresy generowane przez serwer, nie pliki w public/
const SERVER_ROUTES = new Set(['/phone-qr.svg']);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []);
}

function exportsOf(src) {
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) names.add(name);
    }
  }
  return names;
}

const files = walk(path.join(ROOT, 'js'));

test('importy w public/js wskazują istniejące pliki i eksporty', () => {
  const problems = [];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/import\s+(?:\{([^}]*)\}|\*\s+as\s+\w+)\s+from\s+['"]([^'"]+)['"]/g)) {
      const target = path.resolve(path.dirname(file), m[2]);
      const rel = path.relative(ROOT, file);
      if (!fs.existsSync(target)) { problems.push(`${rel}: brak pliku ${m[2]}`); continue; }
      if (!m[1]) continue;
      const have = exportsOf(fs.readFileSync(target, 'utf8'));
      for (const part of m[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0].trim();
        if (name && !have.has(name)) problems.push(`${rel}: ${m[2]} nie eksportuje „${name}”`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test('strony HTML ładują istniejące skrypty i style', () => {
  const problems = [];
  for (const html of fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
    const src = fs.readFileSync(path.join(ROOT, html), 'utf8');
    for (const m of src.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|svg))"/g)) {
      if (!SERVER_ROUTES.has(m[1]) && !fs.existsSync(path.join(ROOT, m[1]))) problems.push(`${html}: brak ${m[1]}`);
    }
  }
  assert.deepEqual(problems, []);
});
