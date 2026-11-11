// Przycisk nagrywania, licznik i blokady w trakcie nagrywania.
import { $ } from '../shared/dom.js';
import { fmtClock } from '../shared/format.js';
import { S, stale, isRecording, isBusy } from './state.js';
import { addLog, banner, phoneIssue } from './log.js';
import { closeSheet } from './sheets.js';
import { renderStatus, decayLevel } from './status.js';

export function toggleRecord() {
  if (!S.phone || !S.signal.open || !S.phonePresent) return;
  const on = !S.phone.recording && !S.phone.recStarting;
  S.signal.send({ type: 'cmd', action: 'record', on });
  S.recPendingUntil = Date.now() + 4000;
  renderRec();
  setTimeout(() => {
    if (S.recPendingUntil && Date.now() >= S.recPendingUntil) {
      S.recPendingUntil = 0;
      const msg = on ? 'Telefon nie potwierdził startu nagrywania!' : 'Telefon nie potwierdził zatrzymania nagrywania!';
      addLog(msg, 'error');
      banner(msg, 'error');
      renderRec();
    }
  }, 4100);
}

export function renderRec() {
  const btn = $('#recBtn');
  const recording = isRecording();
  const pending = S.recPendingUntil > Date.now() || !!S.phone?.recStarting;
  btn.disabled = !S.phone || !S.phonePresent || stale();
  btn.classList.toggle('on', recording);
  btn.classList.toggle('pending', pending);
  btn.title = recording ? 'Stop (spacja)' : 'Nagrywaj (spacja)';
  $('#recTimer').classList.toggle('hidden', !recording);
  document.body.classList.toggle('recording', recording);
  // tego nie da się zmienić w trakcie nagrywania
  $('#fmtBtn').disabled = !S.phone || isBusy();
  $('#flipBtn').disabled = !S.phone || isBusy();
  if (isBusy() && S.sheet === 'fmt') closeSheet();
}

// co 250 ms: licznik, kontrola kontaktu z telefonem, opadanie wskaźnika dźwięku
export function startTicker() {
  setInterval(() => {
    if (isRecording()) $('#recTimer').textContent = fmtClock(S.stateElapsedAt + (Date.now() - S.stateAt));
    if (S.phone && S.phonePresent && stale() && S.phone.recording) {
      phoneIssue('Brak kontaktu z telefonem od kilku sekund! Nie wiadomo, czy nagrywa.');
    }
    renderRec();
    renderStatus();
    decayLevel();
  }, 250);
}

export function initRecording() {
  $('#recBtn').addEventListener('click', toggleRecord);
}
