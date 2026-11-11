// Ujęcia na telefonie: miniatura w rogu, lista z pobieraniem i usuwaniem.
import { $, el, loadJSON } from '../shared/dom.js';
import { fmtDuration, fmtBytes } from '../shared/format.js';
import { dialog } from '../shared/dialog.js';
import { S } from './state.js';
import { svgIcon } from './icons.js';
import { sendCmd } from './commands.js';
import { startDownload } from './downloads.js';

const thumbs = loadJSON('deskThumbs'); // id → dataURL (klatka z podglądu)
let knownTakes = null;
let pendingThumb = null;
let takesKey = '';

// klatka z podglądu jako miniatura ujęcia, które właśnie się skończyło
export function captureThumb() {
  pendingThumb = grabFrame();
}

function grabFrame() {
  const v = $('#remoteVideo');
  if (!v.videoWidth) return null;
  try {
    const n = 128, c = document.createElement('canvas');
    c.width = c.height = n;
    const s = Math.min(v.videoWidth, v.videoHeight);
    c.getContext('2d').drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, n, n);
    return c.toDataURL('image/jpeg', 0.7);
  } catch { return null; }
}

export function renderTakes() {
  const list = S.phone?.takes || [];
  const uploads = S.uploads;
  const ids = list.map((t) => t.id);
  // Miniatury porządkujemy dopiero, gdy znamy listę z telefonu — przy starcie pulpitu jest pusta
  // i wcześniej kasowała wszystkie zapisane miniatury.
  if (S.phone) {
    let thumbsChanged = false;
    if (knownTakes) {
      const fresh = ids.filter((id) => !knownTakes.includes(id));
      if (fresh.length && pendingThumb) { thumbs[fresh[fresh.length - 1]] = pendingThumb; pendingThumb = null; thumbsChanged = true; }
    }
    knownTakes = ids;
    for (const id of Object.keys(thumbs)) if (!ids.includes(id)) { delete thumbs[id]; thumbsChanged = true; }
    // zapis tylko przy zmianie — stan z telefonu przychodzi co 2 s
    if (thumbsChanged) try { localStorage.setItem('deskThumbs', JSON.stringify(thumbs)); } catch {}
  }

  const last = list[list.length - 1];
  const tb = $('#thumbBtn');
  const want = last && thumbs[last.id] ? `img:${last.id}` : 'icon';
  if (tb.dataset.v !== want) {
    tb.dataset.v = want;
    tb.replaceChildren(want === 'icon' ? svgIcon('i-film') : el('img', { src: thumbs[last.id], alt: '' }));
  }
  tb.title = list.length ? `Ujęcia na telefonie (${list.length})` : 'Brak ujęć';

  const key = JSON.stringify([list, Object.keys(thumbs), uploads]);
  if (key === takesKey) return;
  takesKey = key;
  const total = list.reduce((a, t) => a + (t.size || 0), 0);
  $('#takesCount').textContent = list.length ? `${list.length} · ${fmtBytes(total)}` : '';
  const notDownloaded = list.filter((t) => !t.downloaded && !uploads[t.id]);
  const dlAll = $('#downloadAllBtn');
  dlAll.classList.toggle('hidden', !notDownloaded.length);
  dlAll.querySelector('span').textContent = notDownloaded.length === list.length ? 'Pobierz wszystkie' : `Pobierz pozostałe (${notDownloaded.length})`;
  $('#deleteAllBtn').classList.toggle('hidden', list.length < 2);
  $('#takesActions').classList.toggle('hidden', !list.length);

  const ul = $('#takesList');
  ul.innerHTML = '';
  if (!list.length) ul.append(el('li', { class: 'empty', text: 'Brak ujęć na telefonie' }));
  for (const t of [...list].reverse()) ul.append(takeRow(t, uploads[t.id]));
}

function takeRow(t, up) {
  const th = thumbs[t.id];
  const dl = el('button', {
    class: 'dl',
    title: up ? 'Wysyłam na komputer…' : t.downloaded ? 'Pobierz ponownie na komputer' : 'Pobierz na komputer',
    disabled: !!up,
  }, svgIcon('i-download'));
  dl.addEventListener('click', () => startDownload([t.id]));
  const del = el('button', { class: 'del', title: 'Usuń z telefonu' }, svgIcon('i-trash'));
  del.addEventListener('click', async () => {
    const ok = await dialog({
      title: 'Usunąć ujęcie z telefonu?',
      text: t.saved || t.downloaded ? t.name : `${t.name}\n\nTo ujęcie nie jest jeszcze ani w Zdjęciach, ani na komputerze. Po usunięciu przepadnie.`,
      ok: 'Usuń',
      danger: true,
    });
    if (ok) sendCmd({ action: 'delete', id: t.id });
  });
  const status = up
    ? el('span', { class: 'up', text: up.error ? ` · błąd wysyłania` : ` · wysyłam ${up.pct || 0}%` })
    : el('span', {},
      t.saved ? el('span', { class: 'ok', text: ' · w Zdjęciach ✓' }) : null,
      t.downloaded ? el('span', { class: 'ok', text: ' · na komputerze ✓' }) : null);
  return el('li', {},
    el('div', { class: `tthumb${th ? ' img' : ''}` }, th ? el('img', { src: th, alt: '' }) : svgIcon('i-film')),
    el('div', { class: 'info' },
      el('b', { text: t.name.replace(/^ujecie_/, '') }),
      el('span', {},
        `${fmtDuration(t.durationMs || 0)} · ${fmtBytes(t.size)}${t.width ? ` · ${t.width}×${t.height}` : ''}${t.recovered ? ' · odzyskane' : ''}`,
        status),
      up && !up.error ? el('div', { class: 'progress' }, el('i', { style: `width:${up.pct || 0}%` })) : null),
    el('div', { class: 'row-btns' }, dl, del));
}

export function initTakes() {
  $('#deleteAllBtn').addEventListener('click', async () => {
    const list = S.phone?.takes || [];
    if (!list.length) return;
    const unsafe = list.filter((t) => !t.saved && !t.downloaded).length;
    const total = list.reduce((a, t) => a + (t.size || 0), 0);
    const ok = await dialog({
      title: `Usunąć wszystkie ujęcia (${list.length})?`,
      text: `Zwolni to ${fmtBytes(total)} na telefonie.\n\n` + (unsafe
        ? `Ani w Zdjęciach, ani na komputerze: ${unsafe}. Po usunięciu przepadną.`
        : 'Wszystkie są już w Zdjęciach albo na komputerze.'),
      ok: 'Usuń wszystkie',
      danger: true,
    });
    if (ok) sendCmd({ action: 'delete-all', ids: list.map((t) => t.id) });
  });
}
