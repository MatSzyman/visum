// Stan połączenia (kropka przy Dynamic Island), informacja o formacie, wskaźnik dźwięku.
import { $ } from '../shared/dom.js';
import { S, stale, isRecording } from './state.js';

export function renderStatus() {
  const cs = S.pc?.connectionState;
  const open = S.signal?.open;
  const parts = [
    `Serwer: ${open ? 'połączony' : 'brak'}`,
    `Telefon: ${S.phonePresent ? (stale() ? 'nie odpowiada' : 'połączony') : 'brak'}`,
    `Podgląd: ${cs === 'connected' ? 'działa' : cs || 'brak'}`,
  ];
  let state = 'bad';
  if (open && S.phonePresent && !stale() && cs === 'connected') state = 'ok';
  else if (open && S.phonePresent) state = 'warn';
  if (state === 'ok' && isRecording()) state = 'rec';
  $('#statusDot').className = `status-dot ${state}`;
  const text = parts.join(' · ');
  $('#island').title = `${text}\nKliknij, aby otworzyć dziennik (L)`;
  $('#statusText').textContent = text;

  const showPlaceholder = !(cs === 'connected' && $('#remoteVideo').srcObject);
  $('#placeholder').classList.toggle('hidden', !showPlaceholder);
  if (showPlaceholder) {
    $('#placeholder h2').textContent = !open
      ? 'Brak połączenia z serwerem'
      : !S.phonePresent ? 'Czekam na telefon' : 'Łączę podgląd…';
  }
}

export function renderCaptureInfo() {
  const s = S.phone?.settings || {};
  const v = $('#remoteVideo');
  const parts = [];
  if (s.width) parts.push(`Kamera: ${s.width}×${s.height} @ ${Math.round(s.frameRate || 0)} kl/s`);
  if (v.videoWidth) parts.push(`podgląd: ${v.videoWidth}×${v.videoHeight}`);
  if (S.phone && !S.phone.audio) parts.push('⚠ brak mikrofonu');
  parts.push('Nie zmienisz tego w trakcie nagrywania.');
  $('#captureInfo').textContent = parts.join(' · ');
}

// wiadomość 'level' z telefonu (0…1)
export function setLevel(v) {
  S.levelDecay = Math.max(S.levelDecay, v);
  drawLevel(v > 0.95);
}

export function decayLevel() {
  S.levelDecay = Math.max(0, S.levelDecay - 0.03);
  drawLevel();
}

export function drawLevel(clip = false) {
  const w = `${Math.min(100, S.levelDecay * 100)}%`;
  for (const id of ['#tileMeter', '#detailMeter']) {
    const m = $(id);
    if (m) { m.style.width = w; m.classList.toggle('clip', clip); }
  }
}
