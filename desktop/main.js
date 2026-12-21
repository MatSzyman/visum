// Visum — aplikacja desktopowa (Electron): serwer w tle + okno bez ramki w kształcie telefonu.
// Uruchom z kodu: npm run desktop. Instalator: npm run dist.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, Menu, dialog, ipcMain, screen, session, shell } = require('electron');
const { CONFIG_DIR } = require('../server/config');

// Dane Chromium obok ustawień aplikacji; blokada jednej instancji też korzysta z tego folderu.
app.setName('Visum');
app.setPath('userData', path.join(CONFIG_DIR, 'electron'));

// Okno ma stały układ (w jednostkach „punktów” strony): telefon 428×900 + margines na cień z lewej, u góry
// i na dole oraz prawy pas na przyciski okna. Skala s to procent rozmiaru: 100% = 474×920 pikseli.
// Te same liczby są w public/js/desk/viewfinder.js (APP_W, APP_H) — strona sama skaluje do okna.
const LOGICAL_W = 474, LOGICAL_H = 920;
const DEFAULT_PERCENT = 80, MIN_PERCENT = 50, MAX_PERCENT = 150;
const WINDOW_FILE = path.join(CONFIG_DIR, 'window.json');
const ICON = path.join(__dirname, process.platform === 'darwin' ? 'icon.icns' : 'icon.ico');

let win = null;
let backend = null; // { port, cert, close() } z server/index.js
let quitting = false;

function readWindowState() {
  try {
    const { x, y, percent } = JSON.parse(fs.readFileSync(WINDOW_FILE, 'utf8'));
    return { x: Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null, percent: Number.isFinite(percent) ? percent : null };
  } catch { return { x: null, percent: null }; }
}

let currentPercent = DEFAULT_PERCENT;

function saveWindowState() {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  try {
    const [x, y] = win.getPosition();
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
    fs.writeFileSync(WINDOW_FILE, JSON.stringify({ x, y, percent: currentPercent }));
  } catch {}
}

// Największy procent, przy którym okno mieści się na ekranie (z zapasem).
function maxPercentFor(display) {
  const { workArea } = display;
  const fit = Math.min((workArea.height - 16) / LOGICAL_H, (workArea.width - 16) / LOGICAL_W) * 100;
  return Math.max(MIN_PERCENT, Math.min(MAX_PERCENT, Math.floor(fit)));
}

const clampPercent = (percent, display) => Math.max(MIN_PERCENT, Math.min(maxPercentFor(display), Math.round(percent)));
const sizeFor = (percent) => ({ width: Math.round(LOGICAL_W * percent / 100), height: Math.round(LOGICAL_H * percent / 100) });

// Zapisane miejsce używamy tylko wtedy, gdy okno nadal mieści się na którymś ekranie (monitor mógł zniknąć).
function placement(saved, width, height) {
  if (saved) {
    const visible = screen.getAllDisplays().some(({ workArea: a }) =>
      saved.x >= a.x - 20 && saved.y >= a.y - 20 && saved.x + width <= a.x + a.width + 20 && saved.y + height <= a.y + a.height + 20);
    if (visible) return saved;
  }
  return {}; // Electron wyśrodkuje
}

// Zmiana skali z przycisków w oknie: okno rośnie / maleje wokół środka i nie wychodzi poza ekran.
function setPercent(requested) {
  if (!win || win.isDestroyed()) return;
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds);
  const percent = clampPercent(requested, display);
  const { width, height } = sizeFor(percent);
  const a = display.workArea;
  const x = Math.max(a.x, Math.min(a.x + a.width - width, Math.round(bounds.x + bounds.width / 2 - width / 2)));
  const y = Math.max(a.y, Math.min(a.y + a.height - height, Math.round(bounds.y + bounds.height / 2 - height / 2)));
  currentPercent = percent;
  win.setBounds({ x, y, width, height });
  saveWindowState();
}

function showWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow(origin) {
  const saved = readWindowState();
  currentPercent = clampPercent(saved.percent ?? DEFAULT_PERCENT, screen.getPrimaryDisplay());
  const { width, height } = sizeFor(currentPercent);
  win = new BrowserWindow({
    width, height, ...placement(saved.x, width, height),
    useContentSize: true,
    frame: false,          // bez paska tytułu i przycisków Windows — własne przyciski są na obudowie telefonu
    transparent: true,     // okno ma kształt telefonu, narożniki są przezroczyste
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,      // okna przezroczystego w Windows i tak nie da się rozciągać
    maximizable: false,
    title: 'Visum',
    icon: ICON,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  const wc = win.webContents;
  // Okno pokazuje wyłącznie nasz serwer: żadnych nowych okien ani przejść na obce adresy.
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (e, url) => { if (!url.startsWith(`${origin}/`)) e.preventDefault(); });
  wc.on('did-finish-load', () => {
    wc.setVisualZoomLevelLimits(1, 1).catch(() => {}); // rozmiar zmienia się tylko własnymi przyciskami, nie szczypaniem strony
  });
  wc.once('did-finish-load', () => { if (process.env.KAMERA_DEVTOOLS) wc.openDevTools({ mode: 'detach' }); });
  win.once('ready-to-show', () => win.show());
  win.on('moved', saveWindowState);
  win.on('closed', () => { win = null; app.quit(); });

  win.loadURL(`${origin}/desk`);
}

// Własny certyfikat serwera akceptujemy tylko dla localhost i tylko wtedy, gdy to dokładnie ten certyfikat
// (inne certyfikaty przechodzą zwykłą weryfikację, czyli zostaną odrzucone). Weryfikacja obejmuje też
// połączenie WebSocket (wss), którego zdarzenie „certificate-error” nie dotyczy.
function trustOwnCertificate() {
  // odcisk w formacie Electrona: „sha256/” + base64 skrótu SHA-256 certyfikatu
  const hex = new crypto.X509Certificate(backend.cert).fingerprint256.replace(/:/g, '');
  const ownFingerprint = 'sha256/' + Buffer.from(hex, 'hex').toString('base64');
  session.defaultSession.setCertificateVerifyProc((request, callback) => {
    const ours = ['localhost', '127.0.0.1'].includes(request.hostname) && request.certificate.fingerprint === ownFingerprint;
    callback(ours ? 0 : -3); // 0 = zaufany, -3 = zwykła weryfikacja systemu
  });
}

function lockDownPermissions(origin) {
  // Pulpit niczego nie potrzebuje poza pełnym ekranem kadru (dwuklik).
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback, details) =>
    callback(permission === 'fullscreen' && String(details.requestingUrl).startsWith(`${origin}/`)));
}

function wireWindowButtons(origin) {
  const fromOurPage = (e) => String(e.senderFrame?.url || '').startsWith(`${origin}/`);
  ipcMain.on('kamera:minimize', (e) => { if (fromOurPage(e)) BrowserWindow.fromWebContents(e.sender)?.minimize(); });
  ipcMain.on('kamera:close', (e) => { if (fromOurPage(e)) BrowserWindow.fromWebContents(e.sender)?.close(); });
  ipcMain.on('kamera:scale', (e, percent) => { if (fromOurPage(e) && Number.isFinite(percent)) setPercent(percent); });
}

// Okno wyboru folderu Electrona zamiast skryptu PowerShell (ten sam kontrakt: ścieżka albo null).
async function pickFolder(initial) {
  const options = {
    title: "Wybierz folder na ujęcia z iPhone'a",
    defaultPath: initial,
    properties: ['openDirectory', 'createDirectory'],
  };
  const result = win && !win.isDestroyed() ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
  return result.canceled || !result.filePaths[0] ? null : result.filePaths[0];
}

async function openFolder(dir) {
  const error = await shell.openPath(dir);
  if (error) console.log(`Nie mogę otworzyć folderu ${dir}: ${error}`);
}

async function boot() {
  Menu.setApplicationMenu(null);
  try {
    backend = await require('../server').start({ pickFolder, openFolder });
  } catch (e) {
    const busy = e.code === 'EADDRINUSE';
    dialog.showErrorBox(
      'Visum',
      busy
        ? `Port ${e.port || 8443} jest zajęty. Prawdopodobnie działa już druga kopia aplikacji albo „npm start”. Zamknij ją i uruchom aplikację ponownie.\n\nPort musi zostać ten sam, bo iPhone trzyma nagrane ujęcia pod tym adresem.`
        : `Nie udało się uruchomić serwera:\n${e.message}`,
    );
    app.exit(1);
    return;
  }
  const origin = `https://localhost:${backend.port}`;
  trustOwnCertificate();
  lockDownPermissions(origin);
  wireWindowButtons(origin);
  createWindow(origin);
}

if (!app.requestSingleInstanceLock()) {
  app.quit(); // serwer zajmuje port, więc druga kopia nie ma czego uruchamiać; pierwsza pokaże swoje okno
} else {
  app.on('second-instance', showWindow);
  app.on('window-all-closed', () => app.quit());
  // Zamknięcie okna = koniec aplikacji i serwera: najpierw zwalniamy port.
  app.on('before-quit', (e) => {
    if (quitting || !backend) return;
    e.preventDefault();
    quitting = true;
    backend.close().finally(() => app.exit(0));
  });
  app.whenReady().then(boot);
}
