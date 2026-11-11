// Ustawienia użytkownika (config.json w profilu). Na razie: folder na pobrane ujęcia.
// Zmienna DOWNLOAD_DIR nadpisuje wybór użytkownika.
const fs = require('fs');
const { CONFIG_DIR, CONFIG_FILE } = require('./config');
const { log } = require('./log');

function readConfig() {
  try { return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { return {}; }
}

function getDownloadDir() {
  return process.env.DOWNLOAD_DIR || readConfig().downloadDir || null;
}

function setDownloadDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  fs.accessSync(dir, fs.constants.W_OK);
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...readConfig(), downloadDir: dir }, null, 2));
  log(`folder na pobrane ujęcia: ${dir}`);
}

module.exports = { getDownloadDir, setDownloadDir };
