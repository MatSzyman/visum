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

export function updateStatus() {
  const { videoTrack, audioTrack, pc, deskPresent } = S;
  $('#stSignal').textContent = S.signal?.open ? (deskPresent ? 'połączony' : 'czekam na pulpit') : 'brak połączenia z serwerem';
  $('#stPeer').textContent = pc ? PEER_PL[pc.connectionState] || pc.connectionState : (deskPresent ? 'czekam' : '–');
  $('#stCam').textContent = videoTrack
    ? `${videoTrack.label || 'kamera'} ${videoTrack.getSettings().width}×${videoTrack.getSettings().height} ${videoTrack.readyState}${videoTrack.muted ? ' (wstrzymana)' : ''}`
    : '–';
  $('#stMic').textContent = audioTrack ? `${audioTrack.label || 'domyślny'}${audioTrack.readyState === 'ended' ? ' (nie działa)' : ''}` : 'brak';
  $('#stStorage').textContent = S.storageInfo ? `${fmtBytes(S.storageInfo.usage)} / ${fmtBytes(S.storageInfo.quota)}` : '–';
  $('#recBadge').classList.toggle('hidden', !S.recorder);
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
  setInterval(sendState, 2000);
}
