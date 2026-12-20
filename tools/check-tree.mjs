// Uruchamiaj z katalogu repozytorium. Uwzględnij też nowe pliki sprzed git add.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const doc = readFileSync('docs/DRZEWO.md', 'utf8');
const block = doc.match(/^```text\r?\n([\s\S]*?)^```\s*$/m);
if (!block) throw new Error('Brak bloku text w docs/DRZEWO.md');

const listed = new Set();
const dirs = [];
for (const line of block[1].trimEnd().split(/\r?\n/)) {
  const depth = (line.length - line.trimStart().length) / 2;
  const name = line.trimStart().split(/ {2,}/)[0];
  if (!name || !Number.isInteger(depth) || depth > dirs.length) {
    throw new Error(`Błędny wiersz drzewa: ${line}`);
  }
  dirs.length = depth;
  if (name.endsWith('/')) {
    dirs.push(name);
    continue;
  }
  const file = dirs.join('') + name;
  if (listed.has(file)) throw new Error(`Powtórzony plik: ${file}`);
  listed.add(file);
}

const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' });
const actual = new Set(paths.split('\0').filter((file) => file && existsSync(file)));
const missing = [...actual].filter((file) => !listed.has(file));
const outdated = [...listed].filter((file) => !actual.has(file));
for (const file of missing) console.error(`Brak w drzewie: ${file}`);
for (const file of outdated) console.error(`Brak w repozytorium: ${file}`);
if (missing.length || outdated.length) process.exitCode = 1;
else console.log(`Drzewo zgodne z repozytorium. Liczba plików: ${actual.size}.`);
