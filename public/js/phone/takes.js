// Ujęcia zapisane na telefonie: lista, zapis do Zdjęć (menu udostępniania), usuwanie.
import { $, el } from '../shared/dom.js';
import { fmtDuration, fmtBytes } from '../shared/format.js';
import { dialog, notify } from '../shared/dialog.js';
import { S } from './state.js';
import { log } from './log.js';
import * as store from './store.js';
import { resumePreview } from './preview.js';
import { sendState, updateStatus } from './status.js';

export async function refreshTakes() {
  S.takes = (await store.listTakes()).filter((t) => t.complete);
  for (const id of [...S.files.keys()]) if (!S.takes.find((t) => t.id === id)) S.files.delete(id);
  // przygotuj pliki zawczasu — Safari wymaga, by udostępnianie ruszyło od razu po stuknięciu
  for (const t of S.takes) {
    if (!S.files.has(t.id)) {
      try {
        const blob = await store.getTakeBlob(t);
        S.files.set(t.id, new File([blob], t.name, { type: t.mime.split(';')[0] }));
      } catch (e) {
        log('error', `Nie mogę odczytać ujęcia ${t.name}: ${e.message}`);
      }
    }
  }
  try {
    S.storageInfo = await navigator.storage?.estimate?.();
  } catch {}
  renderTakes();
  updateStatus();
  sendState();
}

function renderTakes() {
  const takes = S.takes;
  const list = $('#takesList');
  list.innerHTML = '';
  $('#takesCount').textContent = takes.length ? `(${takes.length})` : '';
  if (!takes.length) list.append(el('li', { class: 'empty', text: 'Brak ujęć. Nagrywanie uruchamiasz z komputera.' }));
  for (const t of [...takes].reverse()) {
    const f = S.files.get(t.id);
    list.append(
      el('li', { class: t.saved ? 'saved' : '' },
        el('div', { class: 'take-info' },
          el('b', { text: t.name }),
          el('span', {
            text: `${fmtDuration(t.durationMs || 0)} · ${fmtBytes(t.size)} · ${t.width || '?'}×${t.height || '?'}` +
              (t.recovered ? ' · odzyskane' : '') + (t.saved ? ' · zapisane ✓' : '') + (t.downloaded ? ' · na komputerze ✓' : ''),
          })
        ),
        el('div', { class: 'take-actions' },
          el('button', { class: 'primary', disabled: !f, onclick: () => saveTakes([t]) }, 'Zapisz'),
          el('button', { class: 'ghost', onclick: () => removeTake(t) }, 'Usuń')
        )
      )
    );
  }
  const unsaved = takes.filter((t) => !t.saved && S.files.has(t.id));
  const btn = $('#saveAllBtn');
  btn.disabled = !unsaved.length;
  btn.textContent = unsaved.length > 1 ? `Zapisz wszystkie (${unsaved.length})` : unsaved.length === 1 ? 'Zapisz (1)' : 'Zapisz wszystkie';
  $('#deleteSavedBtn').classList.toggle('hidden', !takes.some((t) => t.saved));
}

async function saveTakes(list) {
  const fileList = list.map((t) => S.files.get(t.id)).filter(Boolean);
  if (!fileList.length) return;
  const canShareFiles = navigator.canShare && navigator.canShare({ files: fileList });
  if (canShareFiles) {
    try {
      await navigator.share({ files: fileList });
      for (const t of list) await store.updateTake(t.id, { saved: true });
      await refreshTakes();
    } catch (e) {
      if (e.name !== 'AbortError') {
        log('error', `Udostępnianie: ${e.name}: ${e.message}`);
        if (fileList.length > 1) await notify('Nie udało się udostępnić kilku plików naraz. Zapisz ujęcia pojedynczo.');
      }
    } finally {
      resumePreview('share');
    }
    return;
  }
  if (fileList.length > 1 && navigator.canShare && navigator.canShare({ files: [fileList[0]] })) {
    await notify('Ten iPhone nie pozwala udostępnić kilku filmów naraz. Zapisz ujęcia pojedynczo.');
    return;
  }
  // awaryjnie: zwykłe pobieranie (trafia do aplikacji Pliki)
  for (const f of fileList) {
    const url = URL.createObjectURL(f);
    const a = el('a', { href: url, download: f.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export async function removeTake(t, ask = true) {
  if (ask) {
    const ok = await dialog({
      title: 'Usunąć ujęcie?',
      text: t.saved || t.downloaded ? t.name : `${t.name}\n\nTo ujęcie nie jest jeszcze ani w Zdjęciach, ani na komputerze. Po usunięciu przepadnie.`,
      ok: 'Usuń',
      danger: true,
    });
    if (!ok) return;
  }
  await store.deleteTake(t.id);
  S.files.delete(t.id);
  await refreshTakes();
}

// usuwa wskazane ujęcia naraz (nie to, które właśnie się nagrywa — go nie ma na liście)
export async function removeTakes(ids) {
  const wanted = new Set(ids);
  const list = S.takes.filter((t) => wanted.has(t.id));
  for (const t of list) {
    await store.deleteTake(t.id);
    S.files.delete(t.id);
  }
  log('info', `usunięto z pulpitu ujęcia: ${list.length}`);
  await refreshTakes();
}

export function initTakesUI() {
  $('#saveAllBtn').addEventListener('click', () => saveTakes(S.takes.filter((t) => !t.saved && S.files.has(t.id))));
  $('#deleteSavedBtn').addEventListener('click', async () => {
    const saved = S.takes.filter((t) => t.saved);
    const ok = await dialog({
      title: `Usunąć zapisane ujęcia (${saved.length})?`,
      text: 'Znikną z pamięci strony. Kopie w Zdjęciach zostają.',
      ok: 'Usuń',
      danger: true,
    });
    if (!ok) return;
    for (const t of saved) await removeTake(t, false);
  });
}
