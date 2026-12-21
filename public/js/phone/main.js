// Strona telefonu: przejmuje kamerę, wysyła podgląd na komputer, nagrywa na żądanie.
// Jedyne miejsce z kodem wykonywanym przy starcie — pozostałe moduły tylko eksportują funkcje.
import { $ } from '../shared/dom.js';
import { Signal } from '../shared/signal.js';
import { S, want } from './state.js';
import { log, warn } from './log.js';
import * as store from './store.js';
import { refreshDevices, resolveSavedMic, getAudio, openCamera } from './media.js';
import { initPreview, resumePreview } from './preview.js';
import { closePeer } from './peer.js';
import { flushRecording } from './recorder.js';
import { refreshTakes, initTakesUI } from './takes.js';
import { resumeMeter } from './meter.js';
import { keepAwake } from './wake-lock.js';
import { onSignal } from './commands.js';
import { sendState, updateStatus, startStatusTimers } from './status.js';

const pairingCode = location.hash.slice(1);
if (pairingCode) history.replaceState(null, '', location.pathname);

async function start() {
  const btn = $('#startBtn');
  btn.disabled = true;
  btn.textContent = 'Uruchamiam…';
  $('#startError').textContent = '';
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Brak dostępu do kamery: strona musi być otwarta przez https:// (zaakceptuj certyfikat).');
    }
    const response = await fetch('/pair', { method: 'POST', headers: { 'X-Visum-Code': pairingCode } });
    if (!response.ok) throw new Error('Zeskanuj aktualny QR. Aby zmienić telefon, uruchom Visum na komputerze ponownie.');
    // jedno zapytanie o oba uprawnienia
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: want.facing }, width: { ideal: want.width }, height: { ideal: want.height }, frameRate: { ideal: want.fps } },
      audio: true,
    });
    s.getTracks().forEach((t) => t.stop());
    // po zgodzie znamy nazwy urządzeń — włącz zapamiętany mikrofon (np. zewnętrzny)
    await refreshDevices();
    want.audioDeviceId = resolveSavedMic();
    try { await getAudio(); } catch (e) { warn(`Brak mikrofonu: ${e.name}: ${e.message}`); }
    await openCamera();
  } catch (e) {
    log('error', `start: ${e.name}: ${e.message}`);
    $('#startError').textContent =
      e.name === 'NotAllowedError'
        ? 'Brak zgody na kamerę/mikrofon. Ustawienia → Safari → Kamera/Mikrofon → Zezwalaj, potem odśwież stronę.'
        : `${e.name || 'Błąd'}: ${e.message}`;
    btn.disabled = false;
    btn.textContent = 'Spróbuj ponownie';
    return;
  }

  $('#startScreen').classList.add('hidden');
  $('#mainScreen').classList.remove('hidden');
  $('#lens').disabled = false;
  initScreen();
  keepAwake();
  try { await navigator.storage?.persist?.(); } catch {}

  const recovered = await store.recoverInterrupted().catch(() => 0);
  if (recovered) log('info', `odzyskano ${recovered} przerwane ujęcie/a`);
  await refreshTakes();

  S.signal = new Signal('phone', onSignal, (st, code) => {
    if (st === 'closed' && code === 1008) $('#lastError').textContent = 'Sesja wygasła. Po zakończeniu nagrania zeskanuj nowy QR z Visum.';
    if (st === 'replaced') $('#lastError').textContent = 'Inny telefon/karta przejęła rolę kamery.';
    if (st === 'open') log('info', 'sygnalizacja: połączono');
    if (st === 'closed') { S.deskPresent = false; closePeer(); }
    updateStatus();
  });
  updateStatus();
}

function initScreen() {
  const stage = $('#stage');
  const sheet = $('#sheet');
  const lens = $('#lens');
  let idleTimer, holdTimer, noticeTimer, previous;
  let held = false;
  function wake() {
    stage.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (document.body.dataset.mode === 'ready' && !S.recorder && !document.body.classList.contains('preview')
          && sheet.classList.contains('hidden') && $('#notice').classList.contains('hidden')) stage.classList.add('idle');
    }, 20000);
  }
  function openPanel(details) {
    previous = document.activeElement;
    $('#details').classList.toggle('hidden', !details);
    $('#library').classList.toggle('hidden', details);
    sheet.classList.remove('hidden');
    stage.inert = true;
    $('#closeSheet').focus();
  }
  function closePanel() {
    sheet.classList.add('hidden');
    stage.inert = false;
    previous?.focus();
    wake();
  }
  function preview() {
    const visible = document.body.classList.toggle('preview');
    lens.setAttribute('aria-pressed', String(visible));
    $('#previewBtn').textContent = visible ? 'Ukryj podgląd' : 'Podgląd';
    if (visible) resumePreview('tap');
  }
  lens.onpointerdown = () => {
    held = false;
    holdTimer = setTimeout(() => { held = true; openPanel(true); }, 650);
  };
  lens.onpointerup = lens.onpointercancel = lens.onpointerleave = () => clearTimeout(holdTimer);
  lens.onclick = (e) => { if (!held || !e.detail) preview(); };
  $('#previewBtn').onclick = preview;
  $('#gallery').onclick = () => openPanel(false);
  $('#info').onclick = () => openPanel(true);
  $('#closeSheet').onclick = closePanel;
  sheet.onclick = (e) => { if (e.target === sheet) closePanel(); };
  document.addEventListener('keydown', (e) => {
    wake();
    if (e.key === 'Escape' && !sheet.classList.contains('hidden')) closePanel();
  });
  document.addEventListener('pointerdown', wake);
  const notice = $('#notice');
  notice.onclick = () => notice.classList.add('hidden');
  new MutationObserver(() => {
    notice.textContent = $('#lastError').textContent;
    notice.classList.remove('hidden');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(notice.onclick, 10000);
    wake();
  }).observe($('#lastError'), { childList: true });
  new MutationObserver(wake).observe($('#summary'), { childList: true });
  wake();
}

initPreview();
startStatusTimers();

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (S.recorder) warn('Safari przeszło w tło. Nagrywanie może zostać wstrzymane! Wróć do Safari.');
    sendState();
  } else {
    keepAwake();
    resumePreview('visible');
    resumeMeter();
    sendState();
  }
});

// podłączenie/odłączenie mikrofonu lub słuchawek
navigator.mediaDevices?.addEventListener?.('devicechange', async () => {
  await refreshDevices();
  log('info', `zmiana urządzeń: ${S.mics.map((m) => m.label).join(', ')}`);
  sendState();
});

window.addEventListener('pagehide', flushRecording);

$('#startBtn').addEventListener('click', start);
initTakesUI();
