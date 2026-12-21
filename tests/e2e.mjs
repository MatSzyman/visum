// Test e2e: prawdziwy serwer + pulpit + strona telefonu z symulowaną kamerą iPhone'a (Edge/Chrome bez okna).
// Uruchamiaj przez `npm run test:e2e` (tests/run-e2e.mjs ustawia serwer testowy i zmienne E2E_*).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.E2E_BASE;
const OUT = process.env.E2E_OUT;
const DL = process.env.E2E_DOWNLOADS;
const REAL_DIALOG = process.env.E2E_REAL_DIALOG === '1';
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); if (!ok) fails++; };
const until = (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, { timeout, polling: 200 }, arg).then(() => true, () => false);
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(OUT, `${name}.png`), ...opts });
const dialogText = async (page) => (await page.$eval('.dialog', (d) => d.innerText)).split('\n').filter(Boolean).join(' | ');

// Telefon i pulpit w osobnych przeglądarkach — inaczej karta w tle jest usypiana.
const launch = () => puppeteer.launch({
  executablePath: process.env.E2E_BROWSER,
  headless: 'new',
  args: ['--ignore-certificate-errors', '--use-fake-device-for-media-stream=fps=60', '--use-fake-ui-for-media-stream',
    '--autoplay-policy=no-user-gesture-required', '--no-first-run'],
  protocolTimeout: 60000,
});
const browser = await launch();
const browser2 = await launch();
const errors = [];
const watch = (p, name) => {
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
};

// elementy stałego układu pulpitu nie mogą na siebie nachodzić ani wychodzić poza ekran
function overlaps(page) {
  return page.evaluate(() => {
    const sel = ['#lensBtn', '#island', '#torchBtn', '.top-center', '#fmtBtn', '#alertRow', '#zoomRow', '#recBtn', '#thumbBtn', '.mode-tabs', '#flipBtn', '.home-indicator'];
    const scr = document.querySelector('#screen').getBoundingClientRect();
    const boxes = sel.map((s) => [s, document.querySelector(s)])
      .filter(([, e]) => e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden')
      .map(([s, e]) => [s, e.getBoundingClientRect()]).filter(([, r]) => r.width > 0 && r.height > 0);
    const bad = [];
    for (let i = 0; i < boxes.length; i++) {
      const [a, r] = boxes[i];
      if (r.left < scr.left - 0.5 || r.right > scr.right + 0.5 || r.top < scr.top - 0.5 || r.bottom > scr.bottom + 0.5) bad.push(`${a} poza ekranem`);
      for (let j = i + 1; j < boxes.length; j++) {
        const [b, q] = boxes[j];
        const ix = Math.min(r.right, q.right) - Math.max(r.left, q.left);
        const iy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (ix > 0.5 && iy > 0.5) bad.push(`${a} × ${b} (${ix.toFixed(1)}×${iy.toFixed(1)})`);
      }
    }
    const dev = document.querySelector('#device').getBoundingClientRect();
    if (dev.top < -0.5 || dev.left < -0.5 || dev.bottom > innerHeight + 0.5 || dev.right > innerWidth + 0.5) bad.push('telefon nie mieści się w oknie');
    return bad;
  });
}
const checkLayout = async (page, label) => { const ov = await overlaps(page); check(`brak nakładania (${label})`, !ov.length, ov.join('; ')); };

async function recordTake(page, ms) {
  await page.keyboard.press('Space');
  await until(page, () => document.body.classList.contains('recording'));
  await sleep(ms);
  await page.keyboard.press('Space');
  await until(page, () => !document.body.classList.contains('recording'));
  await sleep(1500);
}

// ---------- strona wyboru roli ----------

const desk = await browser.newPage();
watch(desk, 'desk');
await desk.setViewport({ width: 1440, height: 900 });
await desk.evaluateOnNewDocument(() => {
  window.__lsWrites = {};
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { window.__lsWrites[k] = (window.__lsWrites[k] || 0) + 1; return set.call(this, k, v); };
});
await desk.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
check('strona startowa: komputer podpowiada „Komputer”', await desk.$eval('#deskChoice', (e) => e.classList.contains('suggested')));
check('strona startowa: style załadowane', (await desk.$eval('.choice', (e) => getComputedStyle(e).borderRadius)) === '16px');
await shot(desk, '0-start');

// ---------- telefon: nieudane ładowanie modułu jest zgłaszane (a nie cichy martwy przycisk) ----------

{
  const p = await browser.newPage();
  await p.setRequestInterception(true);
  const logs = [];
  p.on('request', (r) => {
    if (r.url().endsWith('/js/phone/media.js')) return r.respond({ status: 404, body: 'brak' });
    if (r.url().endsWith('/log') && r.method() === 'POST') logs.push(r.postData());
    r.continue();
  });
  await p.goto(`${BASE}/phone`, { waitUntil: 'networkidle2' });
  await sleep(500);
  check('błąd ładowania modułu trafia do serwera', logs.some((l) => l.includes('nie udało się załadować pliku')));
  check('błąd ładowania modułu widać na ekranie startowym', (await p.$eval('#startError', (e) => e.textContent)).includes('Nie udało się załadować'));
  await p.close();
}

// ---------- pulpit przed połączeniem telefonu ----------

await desk.goto(`${BASE}/desk`, { waitUntil: 'networkidle2' });
await sleep(800);
await shot(desk, '1-czekam');
await checkLayout(desk, 'czekam');

// ---------- telefon z symulowaną listą kamer iPhone'a ----------

const phone = await browser2.newPage();
watch(phone, 'phone');
await phone.setViewport({ width: 390, height: 844 });
await phone.evaluateOnNewDocument(() => {
  const DEVS = [
    ['back-triple', 'Back Triple Camera', 'environment'], ['back-dualwide', 'Back Dual Wide Camera', 'environment'],
    ['back-dual', 'Back Dual Camera', 'environment'], ['back-uw', 'Back Ultra Wide Camera', 'environment'],
    ['back-wide', 'Back Camera', 'environment'], ['back-tele', 'Back Telephoto Camera', 'environment'], ['front', 'Front Camera', 'user'],
  ];
  // licznik rejestratorów: wykrywa dwa nagrania naraz
  const MR = window.MediaRecorder;
  window.__recorders = [];
  window.MediaRecorder = class extends MR { constructor(...a) { super(...a); window.__recorders.push(this); } };
  const md = navigator.mediaDevices;
  const origEnum = md.enumerateDevices.bind(md);
  md.enumerateDevices = async () => [...(await origEnum()).filter((d) => d.kind !== 'videoinput'),
    ...DEVS.map(([deviceId, label]) => ({ deviceId, label, kind: 'videoinput', groupId: '' }))];
  const origGUM = md.getUserMedia.bind(md);
  md.getUserMedia = async (c) => {
    let pick = null;
    if (c.video && typeof c.video === 'object') {
      const v = { ...c.video };
      const id = v.deviceId?.exact || v.deviceId;
      const fm = v.facingMode?.ideal || v.facingMode?.exact || v.facingMode;
      pick = DEVS.find((d) => d[0] === id) || (fm === 'user' ? DEVS[6] : DEVS[0]);
      delete v.deviceId; delete v.facingMode;
      c = { ...c, video: v };
    }
    const st = await origGUM(c);
    if (pick) for (const t of st.getVideoTracks()) {
      Object.defineProperty(t, 'label', { value: pick[1] });
      const gs = t.getSettings.bind(t);
      t.getSettings = () => ({ ...gs(), deviceId: pick[0], facingMode: pick[2], ...(pick[0] === 'back-triple' ? { zoom: 1 } : {}) });
      if (pick[0] === 'back-triple') { const gc = t.getCapabilities.bind(t); t.getCapabilities = () => ({ ...gc(), zoom: { min: 1, max: 15, step: 0.1 } }); }
    }
    return st;
  };
});
await phone.goto(`${BASE}/phone`, { waitUntil: 'networkidle2' });
await phone.click('#startBtn');
check('podgląd połączony', await until(desk, () => document.querySelector('#placeholder').classList.contains('hidden'), null, 20000));
await sleep(1500);
await shot(desk, '2-podglad');
await shot(phone, 'p1-telefon');
check('telefon: kamera połączona', await until(phone, () => document.body.dataset.mode === 'ready'));
await phone.click('#lens');
check('telefon: podgląd po dotknięciu', await phone.evaluate(() => document.body.classList.contains('preview')));
await phone.click('#previewBtn');
await phone.click('#info');
check('telefon: diagnostyka', await phone.$eval('#details', e => !!e.offsetHeight));
await phone.$eval('#sheet > div', async panel => { await Promise.all(panel.getAnimations().map(a => a.finished)); });
await phone.click('#closeSheet');
await checkLayout(desk, 'podgląd');
check('kropka stanu zielona', (await desk.$eval('#statusDot', (e) => e.className)).includes('ok'));

// pulpit nie zapisuje miniatur do localStorage przy każdym pulsie stanu (co 2 s), tylko przy zmianie
{
  const w0 = await desk.evaluate(() => window.__lsWrites.deskThumbs || 0);
  await sleep(6500);
  const w1 = await desk.evaluate(() => window.__lsWrites.deskThumbs || 0);
  check('miniatury: brak zapisów localStorage bez zmian', w1 - w0 === 0, `zapisów w 6,5 s: ${w1 - w0}`);
}

// ---------- wyspa aparatów / tryb tylnej kamery ----------

check('tryb tylnej kamery: Potrójny', await until(desk, () => document.querySelector('#lensBtn .lens-name')?.textContent === 'Potrójny'));
const pills = await desk.$$eval('#zoomRow button', (bs) => bs.map((x) => x.textContent).join(' '));
check('potrójny: pigułki zoomu 1× 2 3 5 8', pills === '1× 2 3 5 8', pills);
check('3 obiektywy podświetlone', (await desk.$$eval('#lensBtn circle.lit', (c) => c.length)) === 3);
await desk.click('#lensBtn');
await sleep(400);
await shot(desk, '2c-obiektywy');
const lensRows = await desk.$$eval('#lensList button', (bs) => bs.map((b) => b.querySelector('b').textContent));
check('6 trybów tylnej kamery na liście', lensRows.length === 6, lensRows.join(' | '));
await desk.evaluate(() => [...document.querySelectorAll('#lensList button')].find((b) => b.textContent.includes('Ultraszerokokątny')).click());
check('przełączenie na ultraszeroki', await until(desk, () => document.querySelector('#lensBtn .lens-name')?.textContent === 'Ultraszer.'));
check('pigułka .5× aktywna', (await desk.$eval('#zoomRow button.on', (b) => b.textContent).catch(() => '')) === '.5×');
await checkLayout(desk, 'z wyspą aparatów');
await desk.click('#flipBtn');
check('przednia kamera: wyspa ukryta', await until(desk, () => document.querySelector('#lensBtn').classList.contains('invisible')));
await desk.click('#flipBtn');
check('tylna kamera: wyspa wraca', await until(desk, () => !document.querySelector('#lensBtn').classList.contains('invisible')));
await sleep(800);

// ---------- kadr: cały ekran, obraz w całości, bez zniekształceń ----------

{
  const r = await desk.evaluate(() => {
    const st = document.querySelector('#stage').getBoundingClientRect(), sc = document.querySelector('#screen').getBoundingClientRect();
    const v = document.querySelector('#remoteVideo'), g = document.querySelector('#grid').getBoundingClientRect();
    const isl = document.querySelector('#island'), zr = document.querySelector('#recBtn');
    const at = (el) => { const b = el.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); };
    return { full: Math.abs(st.width - sc.width) < 1 && Math.abs(st.height - sc.height) < 1, fit: getComputedStyle(v).objectFit,
      videoAR: +(v.videoWidth / v.videoHeight).toFixed(3), gridAR: +(g.width / g.height).toFixed(3),
      islandOnTop: isl.contains(at(isl)), recOnTop: zr.contains(at(zr)) };
  });
  check('kadr w całości (contain) na całym ekranie', r.full && r.fit === 'contain', JSON.stringify(r));
  check('proporcje obrazu zachowane', Math.abs(r.videoAR - r.gridAR) < 0.02, `obraz ${r.videoAR}, siatka ${r.gridAR}`);
  check('Dynamic Island i nagrywanie nad kadrem', r.islandOnTop && r.recOnTop);
  await shot(desk, '2a-kadr');
}

// ---------- HD · 30 ----------

await desk.click('#fmtBtn');
await sleep(400);
await shot(desk, '3-format');
const fpsButtons = await desk.$$('#fmtRows .fmt-row:nth-child(2) button');
await fpsButtons[0].click();
check('zmiana fps → telefon potwierdza 24', await until(desk, () => document.querySelector('#fmtFps').textContent === '24'));
const qualityButtons = await desk.$$('#fmtRows .fmt-row:nth-child(3) button');
await qualityButtons[2].click();
check('zmiana jakości → 20 Mb/s', await until(desk, () => document.querySelector('#fmtRows .fmt-row:nth-child(3) button.on')?.textContent === '20'));
await desk.keyboard.press('Escape');
await sleep(300);
check('Esc zamyka szufladę', await desk.$eval('#fmtSheet', (e) => e.classList.contains('hidden')));

// ---------- kafelki ----------

await desk.click('#moreBtn');
await sleep(400);
await shot(desk, '4-kafelki');
const clickTile = (label) => desk.evaluate((l) => [...document.querySelectorAll('#tiles .tile')].find((t) => t.textContent.includes(l)).click(), label);
const gridBefore = await desk.$eval('#grid', (e) => e.classList.contains('hidden'));
await clickTile('SIATKA');
await sleep(200);
check('kafelek SIATKA przełącza siatkę', (await desk.$eval('#grid', (e) => e.classList.contains('hidden'))) !== gridBefore);
await clickTile('SIATKA');
await clickTile('MIKROFON');
await sleep(500);
await shot(desk, '5-mikrofon');
check('szczegóły mikrofonu', (await desk.$eval('#detailTitle', (e) => e.textContent)) === 'MIKROFON');
await desk.keyboard.press('Escape');
await desk.keyboard.press('Escape');
await sleep(300);

// ---------- nagrywanie ----------

await desk.keyboard.press('Space');
check('telefon: licznik po potwierdzeniu REC', await until(phone, () => document.body.classList.contains('recording') && !!document.querySelector('#recTime').textContent));
check('spacja startuje nagrywanie', await until(desk, () => document.body.classList.contains('recording')));
await sleep(3200);
await shot(desk, '6-nagrywanie');
await checkLayout(desk, 'nagrywanie');
check('licznik nagrywania czytelny', /^00:00:0[2-9]$/.test(await desk.$eval('#recTimer', (e) => e.textContent)));
check('przód/tył zablokowane w trakcie', await desk.$eval('#flipBtn', (e) => e.disabled));
await desk.click('#recBtn');
check('stop nagrywania', await until(desk, () => !document.body.classList.contains('recording')));
check('miniatura z klatką podglądu', await until(desk, () => !!document.querySelector('#thumbBtn img'), null, 10000));
await sleep(500);
await shot(desk, '7-po-nagraniu');

// miniatura przetrwa przeładowanie pulpitu
await desk.reload({ waitUntil: 'networkidle2' });
check('po przeładowaniu: podgląd wraca', await until(desk, () => document.querySelector('#placeholder').classList.contains('hidden'), null, 20000));
check('po przeładowaniu: miniatura ujęcia zostaje', await until(desk, () => !!document.querySelector('#thumbBtn img'), null, 6000));
await desk.click('#thumbBtn');
await sleep(500);
await shot(desk, '8-ujecia');
const n = await desk.$$eval('#takesList li:not(.empty)', (l) => l.length);
check('ujęcie na liście', n >= 1, `${n}`);

// ---------- pobieranie na komputer ----------

{
  const before = new Set(fs.existsSync(DL) ? fs.readdirSync(DL) : []);
  const fresh = () => fs.readdirSync(DL).filter((f) => !before.has(f));
  check('przycisk „Pobierz wszystkie” widoczny', await desk.$eval('#downloadAllBtn', (b) => !b.classList.contains('hidden')));
  const pressFolderDialog = (button) => new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(HERE, 'helpers', 'press-folder-dialog.ps1'),
      '-ServerPid', process.env.E2E_SERVER_PID, '-Button', button], (err, out) => resolve(`${String(out).trim()}${err ? ' (BŁĄD)' : ''}`));
  });

  await desk.click('#takesList .dl');
  if (REAL_DIALOG) {
    // pierwsze pobranie u nowego użytkownika: pytanie o folder + okno Windows
    check('pierwsze pobranie pyta o folder', !!(await desk.waitForSelector('.dialog', { timeout: 5000 }).catch(() => null)));
    await shot(desk, '8a-pytanie-o-folder');
    console.log('  okno:', await dialogText(desk));
    await desk.click('.dialog .primary');
    console.log('  ', await pressFolderDialog('1'));
    check('wybrany folder pokazany w liście ujęć', await until(desk, (dl) => document.querySelector('#downloadDir').textContent === dl, DL, 15000));
    const cfg = JSON.parse(fs.readFileSync(process.env.E2E_CONFIG_FILE, 'utf8'));
    check('wybór zapisany w profilu użytkownika', cfg.downloadDir === DL);
  } else {
    await sleep(300);
    check('folder ustawiony (DOWNLOAD_DIR) — bez pytania', !(await desk.$('.dialog')));
    check('folder pokazany w liście ujęć', (await desk.$eval('#downloadDir', (e) => e.textContent)) === DL);
  }
  check('ujęcie oznaczone „na komputerze ✓”', await until(desk, () => document.querySelector('#takesList li')?.textContent.includes('na komputerze ✓'), null, 20000));
  await shot(desk, '8b-pobrane');
  const metaSizes = await phone.evaluate(() => new Promise((r) => {
    const q = indexedDB.open('camera-remote');
    q.onsuccess = () => { const g = q.result.transaction('takes').objectStore('takes').getAll(); g.onsuccess = () => r(g.result.map((t) => t.size)); };
  }));
  const files1 = fresh();
  check('plik zapisany na dysku', files1.length === 1 && !files1[0].endsWith('.part'), files1.join(', '));
  if (files1[0]) {
    const bytes = fs.statSync(path.join(DL, files1[0])).size;
    check('plik bajt w bajt jak ujęcie na telefonie', bytes > 1000 && metaSizes.includes(bytes), `${bytes} B`);
  }
  check('„Pobierz wszystkie” schowane, gdy wszystko pobrane', await desk.$eval('#downloadAllBtn', (b) => b.classList.contains('hidden')));

  await desk.click('#takesList .dl');
  await sleep(600);
  check('kolejne pobranie nie pyta o folder', !(await desk.$('.dialog')));
  await sleep(2500);
  check('drugi plik obok pierwszego', fresh().length === 2, fresh().join(', '));

  if (REAL_DIALOG) {
    await desk.click('#changeFolderBtn');
    console.log('  ', await pressFolderDialog('2'));
    await sleep(800);
    check('anulowanie zostawia folder', (await desk.$eval('#downloadDir', (e) => e.textContent)) === DL);
  }

  // sprzątanie: tylko pliki utworzone przez ten test
  for (const f of fresh().filter((f) => /^ujecie_.*\.(mp4|webm)$/.test(f))) fs.rmSync(path.join(DL, f));
}

await desk.click('#takesList .del');
await sleep(400);
await shot(desk, '9-usun');
await desk.click('.dialog .danger');
check('usunięcie ujęcia', await until(desk, (k) => document.querySelectorAll('#takesList li:not(.empty)').length === k - 1, n));
await desk.keyboard.press('Escape');

// ---------- podwójna spacja nie może uruchomić dwóch nagrań naraz ----------

{
  const idbTakes = () => phone.evaluate(() => new Promise((r) => {
    const q = indexedDB.open('camera-remote');
    q.onsuccess = () => { const g = q.result.transaction('takes').objectStore('takes').getAll(); g.onsuccess = () => r(g.result.length); };
  }));
  const before = await idbTakes();
  const recBefore = await phone.evaluate(() => window.__recorders.length);
  await desk.keyboard.press('Space');
  await desk.keyboard.press('Space');
  await until(desk, () => document.body.classList.contains('recording'));
  await sleep(2000);
  await desk.keyboard.press('Space');
  await until(desk, () => !document.body.classList.contains('recording'));
  await sleep(2000);
  const after = await idbTakes();
  const r = await phone.evaluate((n) => ({ created: window.__recorders.length - n, active: window.__recorders.filter((x) => x.state !== 'inactive').length }), recBefore);
  check('podwójna spacja = jedno nagranie', after - before === 1 && r.created === 1 && r.active === 0, `rekordów: +${after - before}, rejestratorów: ${r.created}, nadal nagrywa: ${r.active}`);
  // posprzątaj: usuń to ujęcie z pulpitu
  await desk.click('#thumbBtn');
  await sleep(400);
  const left = await desk.$$eval('#takesList li:not(.empty)', (l) => l.length);
  if (left) {
    await desk.click('#deleteAllBtn').catch(() => {});
    if (await desk.$('.dialog')) await desk.click('.dialog .danger');
    else { await desk.click('#takesList .del'); await desk.click('.dialog .danger'); }
    await until(desk, () => document.querySelectorAll('#takesList li:not(.empty)').length === 0);
  }
  await desk.keyboard.press('Escape');
  await sleep(300);
}

// ---------- strona telefonu: lista ujęć i usuwanie przez okno w aplikacji ----------

for (let i = 0; i < 3; i++) await recordTake(desk, 1600);
await phone.click('#gallery');
await sleep(300);
check('telefon: 3 ujęcia na liście', await until(phone, () => document.querySelectorAll('#takesList li:not(.empty)').length === 3, null, 10000));
await shot(phone, 'p2-telefon-ujecia');
await phone.evaluate(() => [...document.querySelectorAll('#takesList li button')].find((b) => b.textContent === 'Usuń').click());
check('telefon: okno „Usunąć ujęcie?”', !!(await phone.waitForSelector('.dialog', { timeout: 3000 }).catch(() => null)));
await shot(phone, 'p3-telefon-usun');
await phone.click('.dialog .danger');
check('telefon: ujęcie usunięte', await until(phone, () => document.querySelectorAll('#takesList li:not(.empty)').length === 2));
check('telefon: podgląd dalej działa', await phone.$eval('#localVideo', (v) => !v.paused && v.readyState >= 2));

// ---------- usuń wszystkie (pulpit) ----------

await desk.click('#thumbBtn');
check('pulpit: 2 ujęcia na liście', await until(desk, () => document.querySelectorAll('#takesList li:not(.empty)').length === 2, null, 10000));
check('przycisk Usuń wszystkie widoczny', await desk.$eval('#deleteAllBtn', (b) => !b.classList.contains('hidden')));
await desk.click('#deleteAllBtn');
await sleep(400);
await shot(desk, '9b-usun-wszystkie');
console.log('  okno:', await dialogText(desk));
await desk.click('.dialog .danger');
check('usunięto wszystkie ujęcia', await until(desk, () => document.querySelectorAll('#takesList li:not(.empty)').length === 0, null, 10000));
check('przycisk Usuń wszystkie schowany przy pustej liście', await desk.$eval('#deleteAllBtn', (b) => b.classList.contains('hidden')));
check('telefon: lista pusta', await until(phone, () => document.querySelectorAll('#takesList li:not(.empty)').length === 0));
await desk.keyboard.press('Escape');

// ---------- dziennik ----------

await desk.click('#island');
await sleep(400);
await shot(desk, '10-dziennik');
check('Kliknięcie wskaźnika otwiera dziennik', await desk.$eval('#logSheet', (e) => !e.classList.contains('hidden')));
await desk.keyboard.press('Escape');

// ---------- rozmiary okna ----------

for (const [w, h] of [[1920, 1080], [1024, 640], [700, 900]]) {
  await desk.setViewport({ width: w, height: h });
  await sleep(500);
  await checkLayout(desk, `${w}×${h}`);
  await shot(desk, `okno-${w}x${h}`);
}

// ---------- dwa polecenia „nagrywaj” w tej samej chwili (wyścig w telefonie) ----------
// Osobne połączenie WebSocket jako pulpit (prawdziwy pulpit zostaje przez to „zastąpiony”, więc to ostatni krok).
{
  const { default: WebSocket } = await import('ws');
  const idbAll = () => phone.evaluate(() => new Promise((r) => {
    const q = indexedDB.open('camera-remote');
    q.onsuccess = () => { const g = q.result.transaction('takes').objectStore('takes').getAll(); g.onsuccess = () => r(g.result.length); };
  }));
  const before = await idbAll();
  const recBefore = await phone.evaluate(() => window.__recorders.length);
  const ws = new WebSocket(`${BASE.replace('https', 'wss')}/ws`, { rejectUnauthorized: false });
  await new Promise((r) => ws.on('open', r));
  ws.send(JSON.stringify({ type: 'hello', role: 'desk' }));
  await sleep(500);
  ws.send(JSON.stringify({ type: 'cmd', action: 'record', on: true }));
  ws.send(JSON.stringify({ type: 'cmd', action: 'record', on: true }));
  await sleep(2500);
  ws.send(JSON.stringify({ type: 'cmd', action: 'record', on: false }));
  await sleep(2500);
  const r = await phone.evaluate((n) => ({ created: window.__recorders.length - n, active: window.__recorders.filter((x) => x.state !== 'inactive').length }), recBefore);
  const after = await idbAll();
  check('dwa jednoczesne „nagrywaj” = jeden rejestrator', r.created === 1 && r.active === 0, `utworzono: ${r.created}, nadal nagrywa: ${r.active}, rekordów: +${after - before}`);

  // „stop” wysłane w tej samej chwili co „nagrywaj” nie może przepaść
  const recBefore2 = await phone.evaluate(() => window.__recorders.length);
  ws.send(JSON.stringify({ type: 'cmd', action: 'record', on: true }));
  ws.send(JSON.stringify({ type: 'cmd', action: 'record', on: false }));
  await sleep(3000);
  const r2 = await phone.evaluate((n) => ({ created: window.__recorders.length - n, active: window.__recorders.filter((x) => x.state !== 'inactive').length }), recBefore2);
  check('„nagrywaj” + „stop” naraz = nic nie nagrywa dalej', r2.active === 0, `utworzono: ${r2.created}, nadal nagrywa: ${r2.active}`);
  // tu ostrzeżenie o pustym nagraniu jest spodziewane (stop po 0 s)
  for (let i = errors.length - 1; i >= 0; i--) if (errors[i].includes('Nagranie jest puste')) errors.splice(i, 1);
  ws.close();
}

check('brak błędów JS', !errors.length, errors.join(' | '));
await browser.close();
await browser2.close();
console.log(fails ? `\n${fails} FAIL` : '\nWSZYSTKO OK');
process.exit(fails ? 1 : 0);
