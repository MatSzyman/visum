// Stałe i ścieżki serwera.
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT) || 8443;
const PUBLIC_DIR = path.join(ROOT, 'public');

// Rozszerzenia plików, które telefon może wysłać na komputer.
const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v']);

// Ustawienia użytkownika trzymamy w jego profilu, nie w folderze aplikacji: kto dostanie aplikację,
// przy pierwszym pobraniu sam wskaże swój folder.
const CONFIG_DIR =
  process.platform === 'win32' ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Kamera zdalna')
  : process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support', 'Kamera zdalna')
  : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'kamera-zdalna');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

// Certyfikat też w profilu: folder aplikacji (Program Files, app.asar) nie jest zapisywalny.
const CERT_DIR = path.join(CONFIG_DIR, 'certs');

// Folder podpowiadany przy pierwszym wyborze („Pobrane”).
const SUGGESTED_DIR = path.join(os.homedir(), 'Downloads');

module.exports = { ROOT, PORT, PUBLIC_DIR, CERT_DIR, VIDEO_EXT, CONFIG_DIR, CONFIG_FILE, SUGGESTED_DIR };
