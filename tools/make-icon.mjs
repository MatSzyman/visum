// Generuje desktop/icon.ico z public/favicon.svg (ciemna zaokrąglona płytka + kamera).
// Użycie: node tools/make-icon.mjs   (potrzebny Edge/Chrome, tak jak w testach e2e)
// ICO zawiera PNG-i w kilku rozmiarach; 256×256 wymaga electron-builder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [16, 24, 32, 48, 64, 128, 256];

const browserPath = [
  process.env.E2E_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!browserPath) throw new Error('Nie znaleziono Edge/Chrome — ustaw E2E_BROWSER.');

const svg = fs.readFileSync(path.join(ROOT, 'public', 'favicon.svg'), 'utf8');
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const browser = await puppeteer.launch({ executablePath: browserPath, headless: true });
const pngs = [];
try {
  const page = await browser.newPage();
  for (const size of SIZES) {
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0;background:transparent}
      .tile{width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.22)}px;background:linear-gradient(160deg,#252a33,#12141a);display:grid;place-items:center}
      img{width:${Math.round(size * 0.68)}px;height:${Math.round(size * 0.68)}px}</style>
      <div class="tile"><img src="${dataUri}"></div>`);
    pngs.push({ size, data: await page.screenshot({ type: 'png', omitBackground: true }) });
  }
} finally {
  await browser.close();
}

const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2); // typ: ikona
header.writeUInt16LE(pngs.length, 4);
const entries = [];
let offset = 6 + 16 * pngs.length;
for (const { size, data } of pngs) {
  const e = Buffer.alloc(16);
  e.writeUInt8(size === 256 ? 0 : size, 0);
  e.writeUInt8(size === 256 ? 0 : size, 1);
  e.writeUInt16LE(1, 4);   // płaszczyzny
  e.writeUInt16LE(32, 6);  // bity na piksel
  e.writeUInt32LE(data.length, 8);
  e.writeUInt32LE(offset, 12);
  entries.push(e);
  offset += data.length;
}
const out = path.join(ROOT, 'desktop', 'icon.ico');
fs.writeFileSync(out, Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]));
fs.writeFileSync(path.join(ROOT, 'desktop', 'icon.png'), pngs[pngs.length - 1].data); // podgląd / źródło dla innych systemów
console.log(`Zapisano ${out} (${fs.statSync(out).size} B)`);
