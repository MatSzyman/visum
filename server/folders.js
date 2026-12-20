// Wybór i otwieranie folderu na pobrane ujęcia — tylko z tego komputera (pulpit), nie z sieci.
const fs = require('fs');
const { SUGGESTED_DIR } = require('./config');
const { getDownloadDir, setDownloadDir } = require('./settings');
const systemPicker = require('./folder-picker');
const { isLocal, sendJSON } = require('./http-utils');

// pickFolder(initial) → ścieżka albo null (anulowano); openFolder(dir). Domyślnie okna systemowe,
// aplikacja desktopowa podaje własne (okno wyboru Electrona).
function createFolderHandlers({ pickFolder, openFolder } = {}) {
  pickFolder = pickFolder || systemPicker.pickFolder;
  openFolder = openFolder || systemPicker.openFolder;
  let pickerOpen = false;

  // POST /choose-folder — otwiera okno wyboru folderu i zapisuje wybór.
  async function handleChooseFolder(req, res) {
    if (!isLocal(req)) return res.writeHead(403).end();
    if (pickerOpen) return sendJSON(res, 409, { error: 'Okno wyboru folderu jest już otwarte.' });
    pickerOpen = true;
    try {
      let dir;
      try {
        dir = await pickFolder(getDownloadDir() || SUGGESTED_DIR);
      } catch (e) {
        // brak okna systemowego (np. Linux bez zenity) — użyj „Pobrane”
        console.log(`Nie mogę otworzyć okna wyboru folderu (${e.message}), używam ${SUGGESTED_DIR}`);
        dir = SUGGESTED_DIR;
      }
      if (!dir) return sendJSON(res, 200, { cancelled: true, downloadDir: getDownloadDir() });
      try {
        setDownloadDir(dir);
      } catch (e) {
        return sendJSON(res, 200, { error: `Nie mogę zapisywać w tym folderze: ${e.message}`, downloadDir: getDownloadDir() });
      }
      sendJSON(res, 200, { downloadDir: getDownloadDir() });
    } finally {
      pickerOpen = false;
    }
  }

  // POST /open-folder — pokazuje folder w Eksploratorze / Finderze.
  function handleOpenFolder(req, res) {
    if (!isLocal(req)) return res.writeHead(403).end();
    const dir = getDownloadDir();
    if (!dir) return res.writeHead(409).end();
    fs.mkdirSync(dir, { recursive: true });
    openFolder(dir);
    res.writeHead(204).end();
  }

  return { handleChooseFolder, handleOpenFolder };
}

module.exports = { createFolderHandlers };
