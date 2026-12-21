// Stan telefonu: migawka wysyłana na pulpit + pasek stanu na ekranie telefonu.
import { $ } from '../shared/dom.js';
import { fmtDuration, fmtBytes } from '../shared/format.js';
import { S, want, advanced } from './state.js';
import { capsSnapshot, settingsSnapshot } from './media.js';
import { pickMime } from './recorder.js';

function snapshot() {
  const { videoTrack, audioTrack, recorder, rec } = S;
  return {
    type: 'state',
    recording: !!(recorder && rec?.startedAt),
    recStarting: !!recorder && !rec?.startedAt,
    recElapsed: rec?.startedAt ? Date.now() - rec.startedAt : 0,
    camera: videoTrack ? { label: videoTrack.label, deviceId: videoTrack.getSettings().deviceId, state: videoTrack.readyState, muted: videoTrack.muted } : null,
    audio: !!audioTrack && audioTrack.readyState === 'live',
    mic: audioTrack ? { label: audioTrack.label, deviceId: audioTrack.getSettings().deviceId, chosen: want.audioDeviceId } : null,
    mics: S.mics,
    devices: S.devices,
    settings: settingsSnapshot(),
    caps: capsSnapshot(),
    want,
    advanced,
    takes: S.takes.map((t) => ({ id: t.id, name: t.name, durationMs: t.durationMs, size: t.size, saved: !!t.saved, downloaded: !!t.downloaded, recovered: !!t.recovered, width: t.width, height: t.height })),
    storage: S.storageInfo ? { usage: S.storageInfo.usage, quota: S.storageInfo.quota } : null,
    mime: pickMime(),
    visible: document.visibilityState,
    ua: navigator.userAgent,
  };
}

export function sendState() {
  if (S.signal?.open) S.signal.send(snapshot());
}

const PEER_PL = { new: 'łączę…', connecting: 'łączę…', connected: 'działa', disconnected: 'przerwany', failed: 'błąd', closed: 'zamknięty' };

export function updateSummary() {
  const { signal, deskPresent, pc, videoTrack, audioTrack, storageInfo, uploadPct, rec } = S;
  const connected = signal?.open && deskPresent;
  const alerts = [];
  if (signal?.replaced) alerts.push('Inna karta przejęła kamerę');
  else if (signal && !signal.open) alerts.push('Przywracanie połączenia…');
  else if (S.recorder && !connected) alerts.push('Brak połączenia z komputerem');
  else if (connected && ['failed', 'disconnected'].includes(pc?.connectionState)) alerts.push('Przerwano podgląd na komputerze');
  if (videoTrack?.readyState !== 'live' || videoTrack.muted) alerts.push('Kamera niedostępna');
  if (audioTrack?.readyState !== 'live' || audioTrack.muted) alerts.push('Mikrofon niedostępny');
  if (storageInfo?.quota && storageInfo.quota - storageInfo.usage < 512 * 1024 ** 2) alerts.push('Mało miejsca na ujęcia');

  let mode = connected ? 'ready' : 'waiting';
  let title = connected ? 'Kamera połączona' : 'Oczekiwanie na komputer';
  if (S.recorder) {
    title = rec?.startedAt ? 'Nagrywanie' : 'Uruchamianie nagrania…';
    $('#recTime').textContent = rec?.startedAt ? fmtDuration(Date.now() - rec.startedAt) : '';
  } else if (alerts.length) {
    mode = 'warning';
    title = alerts.shift();
  } else if (uploadPct != null) {
    mode = 'upload';
    title = 'Przesyłanie · ' + uploadPct + '%';
  }
  document.body.dataset.mode = mode;
  for (const [id, value] of [['#summary', title], ['#warning', alerts.join('\n')]]) {
    if ($(id).textContent !== value) {
      $(id).textContent = value;
      $('#stage').classList.remove('idle');
    }
  }
}

export function updateStatus() {
  const { videoTrack, audioTrack, pc, deskPresent } = S;
  $('#stSignal').textContent = S.signal?.open ? (deskPresent ? 'połączony' : 'czekam na pulpit') : 'brak połączenia z serwerem';
  $('#stPeer').textContent = pc ? PEER_PL[pc.connectionState] || pc.connectionState : (deskPresent ? 'czekam' : '–');
  $('#stCam').textContent = videoTrack
    ? `${videoTrack.label || 'kamera'} ${videoTrack.getSettings().width}×${videoTrack.getSettings().height} ${videoTrack.readyState}${videoTrack.muted ? ' (wstrzymana)' : ''}`
    : '–';
  $('#stMic').textContent = audioTrack ? `${audioTrack.label || 'domyślny'}${audioTrack.readyState === 'ended' ? ' (nie działa)' : ''}` : 'brak';
  $('#stStorage').textContent = S.storageInfo ? `${fmtBytes(S.storageInfo.usage)} / ${fmtBytes(S.storageInfo.quota)}` : '–';
  updateSummary();
  document.body.classList.toggle('recording', !!(S.recorder && S.rec?.startedAt));
}

// coś się zmieniło: odśwież ekran telefonu i powiadom pulpit
export function changed() {
  updateStatus();
  sendState();
}

export function startStatusTimers() {
  setInterval(() => {
    if (S.rec?.startedAt) $('#recTime').textContent = fmtDuration(Date.now() - S.rec.startedAt);
  }, 250);
  // puls stanu co 2 s — pulpit pozna, że telefon żyje
  setInterval(() => { updateSummary(); sendState(); }, 2000);
}
