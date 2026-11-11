// Uruchamia test e2e jedną komendą: stawia serwer testowy (port 9443, czysty profil), odpala tests/e2e.mjs, sprząta.
//
//   npm run test:e2e                       — pobieranie do folderu tymczasowego, bez okien systemowych
//   npm run test:e2e -- --real-folder-dialog
//       — dodatkowo pierwsze uruchomienie z prawdziwym oknem Windows „wybierz folder”
//         (okno proponuje Twoje „Pobrane”; test usuwa po sobie tylko pliki, które sam utworzył)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_DIALOG = process.argv.includes('--real-folder-dialog') && process.platform === 'win32';
const PORT = 9443;
const WORK = path.join(os.tmpdir(), 'kamera-e2e');
const APPDATA = path.join(WORK, 'appdata');
const DOWNLOADS = REAL_DIALOG ? path.join(os.homedir(), 'Downloads') : path.join(WORK, 'downloads');
const OUT = path.join(ROOT, 'tests', 'output');

// plik startowy serwera bierzemy z "npm start", żeby test zawsze uruchamiał to samo co użytkownik
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const entry = pkg.scripts.start.replace(/^node\s+/, '').trim();

function findBrowser() {
  const candidates = [
    process.env.E2E_BROWSER,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const hit = candidates.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('Nie znaleziono Edge/Chrome — ustaw E2E_BROWSER na ścieżkę przeglądarki.');
  return hit;
}

function waitForServer(timeoutMs = 15000) {
  const until = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      https.get({ host: 'localhost', port: PORT, path: '/info', rejectUnauthorized: false }, (res) => { res.resume(); resolve(); })
        .on('error', () => (Date.now() > until ? reject(new Error('serwer testowy nie wystartował')) : setTimeout(tryOnce, 250)));
    };
    tryOnce();
  });
}

fs.rmSync(APPDATA, { recursive: true, force: true });
fs.mkdirSync(APPDATA, { recursive: true });
if (!REAL_DIALOG) { fs.rmSync(DOWNLOADS, { recursive: true, force: true }); fs.mkdirSync(DOWNLOADS, { recursive: true }); }
fs.rmSync(OUT, { recursive: true, force: true });

const serverEnv = { ...process.env, PORT: String(PORT), APPDATA, XDG_CONFIG_HOME: APPDATA };
if (REAL_DIALOG) delete serverEnv.DOWNLOAD_DIR; else serverEnv.DOWNLOAD_DIR = DOWNLOADS;
const server = spawn(process.execPath, [entry], { cwd: ROOT, env: serverEnv, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });

let code = 1;
try {
  await waitForServer();
  code = await new Promise((resolve) => {
    const e2e = spawn(process.execPath, [path.join(ROOT, 'tests', 'e2e.mjs')], {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        E2E_BASE: `https://localhost:${PORT}`,
        E2E_OUT: OUT,
        E2E_DOWNLOADS: DOWNLOADS,
        E2E_REAL_DIALOG: REAL_DIALOG ? '1' : '',
        E2E_SERVER_PID: String(server.pid),
        E2E_CONFIG_FILE: path.join(APPDATA, process.platform === 'win32' ? 'Kamera zdalna' : 'kamera-zdalna', 'config.json'),
        E2E_BROWSER: findBrowser(),
      },
    });
    e2e.on('exit', (c) => resolve(c ?? 1));
  });
} catch (e) {
  console.error(e.message);
} finally {
  server.kill();
}
if (code !== 0) console.log(`\n--- log serwera testowego ---\n${serverLog.slice(-3000)}`);
console.log(`Zrzuty ekranu: ${OUT}`);
process.exit(code);
