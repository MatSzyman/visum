// Pobieranie ujęć na komputer: wybór folderu (przy pierwszym razie), postęp wysyłania z telefonu.
import { $ } from '../shared/dom.js';
import { dialog } from '../shared/dialog.js';
import { postAction } from '../shared/api.js';
import { S } from './state.js';
import { addLog } from './log.js';
import { sendCmd } from './commands.js';
import { renderTakes } from './takes.js';

let choosing = false;

export async function startDownload(ids) {
  if (!ids.length) return;
  if (!(await ensureFolder())) return;
  for (const id of ids) S.uploads[id] = { pct: 0 };
  sendCmd({ action: 'upload', ids });
  renderTakes();
}

// przy pierwszym pobraniu użytkownik sam wskazuje folder docelowy
async function ensureFolder() {
  if (S.downloadDir) return true;
  const ok = await dialog({
    title: 'Gdzie zapisywać ujęcia?',
    text: `Wybierz folder na tym komputerze, do którego będą trafiać ujęcia z iPhone’a.${S.suggestedDir ? `\nPodpowiadam: ${S.suggestedDir}` : ''}\n\nFolder zmienisz później w liście ujęć.`,
    ok: 'Wybierz folder',
  });
  return ok && chooseFolder();
}

async function chooseFolder() {
  if (choosing) return false;
  choosing = true;
  renderFolder();
  try {
    const r = await postAction('/choose-folder');
    if (r.status === 403) throw new Error('folder można wybrać tylko na komputerze, na którym działa serwer');
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    S.downloadDir = j.downloadDir || null;
    if (!j.cancelled) addLog(`Folder na pobrane ujęcia: ${S.downloadDir}`);
    return !!S.downloadDir && !j.cancelled;
  } catch (e) {
    addLog(`Wybór folderu: ${e.message}`, 'error');
    await dialog({ title: 'Nie udało się wybrać folderu', text: e.message, cancel: null });
    return false;
  } finally {
    choosing = false;
    renderFolder();
  }
}

export function renderFolder() {
  $('#downloadDir').textContent = choosing ? 'wybierz folder w oknie systemu…' : S.downloadDir || 'jeszcze niewybrany';
  $('#openFolderBtn').classList.toggle('hidden', !S.downloadDir || choosing);
  $('#changeFolderBtn').textContent = S.downloadDir ? 'Zmień' : 'Wybierz folder';
  $('#changeFolderBtn').disabled = choosing;
}

// wiadomość 'upload' z telefonu: { id, pct } | { id, done, file } | { id, error }
export function onUpload(m) {
  if (m.done) {
    delete S.uploads[m.id];
    addLog(`Pobrano na komputer: ${m.file}`);
  } else if (m.error) {
    delete S.uploads[m.id];
    addLog(`Pobieranie nie powiodło się: ${m.error}`, 'error');
  } else {
    S.uploads[m.id] = { pct: m.pct || 0 };
  }
  renderTakes();
}

export function clearUploads() {
  for (const id of Object.keys(S.uploads)) delete S.uploads[id];
}

export function initDownloads() {
  $('#changeFolderBtn').addEventListener('click', chooseFolder);
  $('#downloadAllBtn').addEventListener('click', () =>
    startDownload((S.phone?.takes || []).filter((t) => !t.downloaded && !S.uploads[t.id]).map((t) => t.id)));
  $('#openFolderBtn').addEventListener('click', () => {
    postAction('/open-folder').catch(() => addLog('Nie udało się otworzyć folderu', 'error'));
  });
}
