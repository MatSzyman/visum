// Test dymny aplikacji desktopowej (Electron): `npm run test:desktop`.
// Uruchamia prawdziwą aplikację na porcie 9444 z czystym profilem, sprawdza okno bez ramki, kod QR,
// przyciski okna, pełny ekran kadru i to, że zamknięcie okna własnym przyciskiem zwalnia port.
// Zrzuty ekranu: tests/output/desktop/. Wymaga ekranu (okno Electrona jest prawdziwe).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import https from 'node:https';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const electronPath = createRequire(import.meta.url)('electron');
const PORT = 9444, DEBUG_PORT = 9333;
const WORK = path.join(os.tmpdir(), 'kamera-desktop-smoke');
const OUT = path.join(ROOT, 'tests', 'output', 'desktop');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? '✔' : '✖'} ${name}${ok ? '' : ` — ${extra}`}`); if (!ok) failed++; };

const portFree = (port) => new Promise((resolve) => {
  const s = net.createServer();
  s.once('error', () => resolve(false));
  s.listen(port, '0.0.0.0', () => s.close(() => resolve(true)));
});

async function waitFor(fn, ms = 20000, step = 250) {
  const until = Date.now() + ms;
  while (Date.now() < until) { try { const v = await fn(); if (v) return v; } catch {} await sleep(step); }
  return null;
}

const getInfo = () => new Promise((resolve, reject) =>
  https.get({ host: '127.0.0.1', port: PORT, path: '/info', rejectUnauthorized: false }, (res) => {
    let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve(JSON.parse(b)));
  }).on('error', reject));

fs.rmSync(WORK, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(WORK, 'appdata'), { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const env = { ...process.env, APPDATA: path.join(WORK, 'appdata'), XDG_CONFIG_HOME: path.join(WORK, 'appdata'), PORT: String(PORT), DOWNLOAD_DIR: path.join(WORK, 'downloads') };
delete env.ELECTRON_RUN_AS_NODE;
// KAMERA_EXE="dist/win-unpacked/Kamera zdalna.exe" npm run test:desktop sprawdza spakowaną wersję (asar, certyfikat w profilu)
const PACKED = process.env.KAMERA_EXE ? path.resolve(ROOT, process.env.KAMERA_EXE) : null;
const launch = () => spawn(PACKED || electronPath, PACKED ? [`--remote-debugging-port=${DEBUG_PORT}`] : [`--remote-debugging-port=${DEBUG_PORT}`, ROOT], { env, stdio: ['ignore', 'pipe', 'pipe'] });

let log = '';
const app = launch();
app.stdout.on('data', (d) => { log += d; });
app.stderr.on('data', (d) => { log += d; });
const exited = new Promise((resolve) => app.on('exit', (code) => resolve(code)));

// Na Windows Chromium może zgłaszać „visible” także po zminimalizowaniu okna.
// Sprawdzaj okno uruchomionego procesu, również przy przywracaniu drugą instancją.
async function waitForMinimized(page, expected) {
  if (process.platform !== 'win32') {
    return waitFor(() => page.evaluate((value) => document.hidden === value, expected), 5000);
  }
  const script = `
    Add-Type -Name Window -Namespace Smoke -MemberDefinition '[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hwnd);'
    $process = Get-Process -Id ${app.pid} -ErrorAction Stop
    for ($i = 0; $i -lt 50; $i++) {
      $process.Refresh()
      $hwnd = $process.MainWindowHandle
      if ($hwnd -ne 0 -and [Smoke.Window]::IsIconic($hwnd) -eq $${expected}) { Write-Output 'ok'; break }
      Start-Sleep -Milliseconds 100
    }`;
  return execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
    { windowsHide: true, encoding: 'utf8', timeout: 10000 }).trim() === 'ok';
}

let browser;
try {
  const up = await waitFor(() => fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`).then((r) => r.ok));
  check('aplikacja wystartowała', !!up, log.slice(-500));
  if (PACKED) console.log(`  (spakowana wersja: ${PACKED})`);
  browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${DEBUG_PORT}`, defaultViewport: null });
  const page = await waitFor(async () => (await browser.pages()).find((p) => p.url().includes('/desk')));
  check('okno ładuje pulpit', !!page);

  await waitFor(() => page.evaluate(() => document.querySelector('#logList')?.textContent.includes('Połączono z serwerem')));
  check('pulpit połączył się z serwerem (wss)', await page.evaluate(() => document.querySelector('#logList').textContent.includes('Połączono z serwerem')));
  check('tryb aplikacji włączony', await page.evaluate(() => document.documentElement.classList.contains('in-app') && !!window.kameraDesktop));
  check('/info odpowiada', !!(await getInfo()).phoneUrl);

  // okno ma kształt telefonu, nic nie wystaje, przyciski okna są widoczne pod przyciskiem zasilania
  const geo = await page.evaluate(() => {
    const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    return { win: [innerWidth, innerHeight], dev: r('#device'), min: r('#winMin'), close: r('#winClose'), qr: r('#placeholder .qr'), img: document.querySelector('#placeholder .qr').naturalWidth, bg: getComputedStyle(document.body).backgroundColor };
  });
  check('telefon mieści się w oknie', geo.dev.l >= 0 && geo.dev.t >= 0 && geo.dev.r <= geo.win[0] && geo.dev.b <= geo.win[1], JSON.stringify(geo));
  check('okno jest zwarte (domyślnie 80%: ok. 379×736)', geo.win[0] <= 400 && geo.win[1] <= 760, geo.win.join('×'));
  check('tło strony przezroczyste', geo.bg === 'rgba(0, 0, 0, 0)', geo.bg);
  check('przyciski okna wystają z prawego boku telefonu i mieszczą się w oknie', geo.min.r > geo.dev.r + 10 && geo.close.r > geo.dev.r + 10 && geo.min.r <= geo.win[0] && geo.close.r <= geo.win[0], JSON.stringify([geo.dev, geo.min, geo.close]));
  check('przyciski okna nie nachodzą na siebie', geo.min.b < geo.close.t, JSON.stringify([geo.min, geo.close]));
  check('kod QR załadowany', geo.img > 0 && geo.qr.w > 100);

  await page.screenshot({ path: path.join(OUT, '1-czekam-na-telefon.png') });
  await page.hover('#winClose');
  await sleep(300);
  await page.screenshot({ path: path.join(OUT, '2-hover-zamknij.png') });
  await page.hover('#winMin');
  await sleep(300);
  await page.screenshot({ path: path.join(OUT, '3-hover-minimalizuj.png') });

  // skalowanie w procentach: przycisk rozmiaru, Ctrl + / − / 0, Ctrl + kółko; wszystko w telefonie rośnie razem z oknem
  const size = () => page.evaluate(() => ({ w: innerWidth, h: innerHeight, dev: document.querySelector('#device').getBoundingClientRect().width, pct: document.querySelector('#scaleValue').textContent }));
  const sizeIs = async (w) => { const ok = await waitFor(async () => (await size()).w === w, 5000); await sleep(200); return ok; }; // chwila na przeliczenie układu strony
  const at = (pct) => Math.round(474 * pct / 100);
  check('domyślny rozmiar to 80%', geo.win[0] === at(80), String(geo.win));
  await page.click('#winSize');
  check('zielone kółko otwiera regulację rozmiaru', await page.evaluate(() => document.querySelector('#scalePop').classList.contains('open')));
  await page.screenshot({ path: path.join(OUT, '4-regulacja-rozmiaru.png') });
  await page.click('#scaleUp');
  check('„+” powiększa okno do 85%', !!(await sizeIs(at(85))), JSON.stringify(await size()));
  const grown = await size();
  check('telefon rośnie razem z oknem (proporcje bez zmian)', Math.abs(grown.dev / grown.w - geo.dev.w / geo.win[0]) < 0.005 && Math.abs(grown.h / grown.w - geo.win[1] / geo.win[0]) < 0.01, JSON.stringify([grown, geo]));
  check('etykieta pokazuje 85%', (await size()).pct === '85%', (await size()).pct);
  await page.click('#scaleDown');
  await page.click('#scaleDown');
  check('„−” zmniejsza okno do 75%', !!(await sizeIs(at(75))), JSON.stringify(await size()));
  await page.mouse.move(180, 300);
  for (let i = 0; i < 5; i++) { await page.keyboard.down('Control'); await page.keyboard.press('-'); await page.keyboard.up('Control'); await sleep(120); }
  check('Ctrl i „−” zmniejsza okno do 50% i nie niżej', !!(await sizeIs(at(50))), JSON.stringify(await size()));
  await page.screenshot({ path: path.join(OUT, '5-rozmiar-50.png') });
  for (let i = 0; i < 14; i++) { await page.keyboard.down('Control'); await page.keyboard.press('='); await page.keyboard.up('Control'); await sleep(120); }
  const top = await size();
  check('Ctrl i „+” powiększa okno do 120% (po drodze nie wychodzi poza ekran)', top.w >= at(120), JSON.stringify(top));
  await page.screenshot({ path: path.join(OUT, '6-rozmiar-120.png') });
  await page.keyboard.down('Control'); await page.keyboard.press('0'); await page.keyboard.up('Control');
  check('Ctrl 0 przywraca 80%', !!(await sizeIs(at(80))), JSON.stringify(await size()));
  await page.mouse.move(180, 300);
  await page.keyboard.down('Control');
  await page.mouse.wheel({ deltaY: -100 });
  await page.keyboard.up('Control');
  check('Ctrl + kółko w górę powiększa okno', !!(await sizeIs(at(85))), JSON.stringify(await size()));
  await page.keyboard.down('Control'); await page.keyboard.press('0'); await page.keyboard.up('Control');
  await sizeIs(at(80));
  await page.mouse.click(180, 300); // klik poza regulacją zamyka pigułkę
  check('klik poza regulacją zamyka ją', await page.evaluate(() => !document.querySelector('#scalePop').classList.contains('open')));

  // pełny ekran kadru (klawisz F) i powrót do rozmiaru okna
  await page.mouse.move(180, 300);
  await page.keyboard.press('f');
  const fs1 = await waitFor(() => page.evaluate(() => !!document.fullscreenElement));
  check('F: kadr na pełnym ekranie', !!fs1);
  const big = await page.evaluate(() => [innerWidth, innerHeight]);
  await page.keyboard.press('f');
  const back = await waitFor(() => page.evaluate(() => !document.fullscreenElement));
  await sleep(500);
  const after = await page.evaluate(() => [innerWidth, innerHeight]);
  check('F: powrót do rozmiaru okna', !!back && after[0] === geo.win[0] && after[1] === geo.win[1], `przed ${geo.win}, pełny ${big}, po ${after}`);

  // druga kopia aplikacji nie startuje drugiego serwera, tylko oddaje fokus pierwszej
  const second = launch();
  const secondCode = await Promise.race([new Promise((r) => second.on('exit', r)), sleep(15000).then(() => 'timeout')]);
  if (secondCode === 'timeout') second.kill();
  check('druga kopia kończy się od razu (jedna instancja)', secondCode === 0, String(secondCode));
  check('pierwsza kopia nadal działa', !!(await getInfo()).phoneUrl);

  // minimalizacja własnym przyciskiem i przywrócenie przez drugą kopię aplikacji
  await page.click('#winMin');
  check('przycisk „Minimalizuj” minimalizuje okno', await waitForMinimized(page, true));
  const third = launch();
  await Promise.race([new Promise((r) => third.on('exit', r)), sleep(10000)]);
  check('druga kopia przywraca zminimalizowane okno', await waitForMinimized(page, false));
  await sleep(300);

  // zamknięcie własnym przyciskiem kończy aplikację i zwalnia port
  check('port zajęty, gdy aplikacja działa', (await portFree(PORT)) === false);
  await page.click('#winClose').catch(() => {});
  const code = await Promise.race([exited, sleep(15000).then(() => 'timeout')]);
  check('przycisk „Zamknij” kończy aplikację', code === 0, String(code));
  check('port zwolniony po zamknięciu', await waitFor(() => portFree(PORT), 5000));
} catch (e) {
  check('test dymny bez wyjątku', false, e.stack || e.message);
} finally {
  try { await browser?.disconnect(); } catch {}
  if (app.exitCode === null) app.kill();
}
if (failed) console.log(`\n--- log aplikacji ---\n${log.slice(-2000)}`);
console.log(`Zrzuty ekranu: ${OUT}`);
process.exit(failed ? 1 : 0);
