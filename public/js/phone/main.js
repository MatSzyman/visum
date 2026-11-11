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

async function start() {
  const btn = $('#startBtn');
  btn.disabled = true;
  btn.textContent = 'Uruchamiam…';
  $('#startError').textContent = '';
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Brak dostępu do kamery: strona musi być otwarta przez https:// (zaakceptuj certyfikat).');
    }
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
  keepAwake();
  try { await navigator.storage?.persist?.(); } catch {}

  const recovered = await store.recoverInterrupted().catch(() => 0);
  if (recovered) log('info', `odzyskano ${recovered} przerwane ujęcie/a`);
  await refreshTakes();

  S.signal = new Signal('phone', onSignal, (st) => {
    if (st === 'replaced') $('#lastError').textContent = 'Inny telefon/karta przejęła rolę kamery.';
    if (st === 'open') log('info', 'sygnalizacja: połączono');
    if (st === 'closed') { S.deskPresent = false; closePeer(); }
    updateStatus();
  });
  updateStatus();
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
