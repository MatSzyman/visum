// Kamera i mikrofon: otwieranie, przełączanie, ustawienia na żywo (zoom, ostrość, ekspozycja…).
import { S, want, advanced, LIVE_KEYS, CAP_KEYS } from './state.js';
import { log, warn } from './log.js';
import { showPreview, resumePreview } from './preview.js';
import { startMeter } from './meter.js';
import { tunePreview } from './peer.js';
import { changed, sendState } from './status.js';

// Mikrofon: wybór zapamiętany w przeglądarce (id + nazwa, bo Safari potrafi zmienić id).
function savedMic() {
  try { return JSON.parse(localStorage.getItem('mic') || 'null'); } catch { return null; }
}

export function resolveSavedMic() {
  const s = savedMic();
  if (!s) return null;
  const hit = S.mics.find((m) => m.deviceId === s.id) || S.mics.find((m) => m.label === s.label);
  return hit ? hit.deviceId : null;
}

// Bez filtrów do rozmów: przy zwykłym `audio: true` Safari przetwarza dźwięk jak w rozmowie, co psuje nagranie.
const RAW_AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

export async function getAudio() {
  if (S.audioTrack) { S.audioTrack.onended = null; S.audioTrack.stop(); }
  S.audioTrack = null;
  let s;
  try {
    s = await navigator.mediaDevices.getUserMedia({
      audio: want.audioDeviceId ? { ...RAW_AUDIO, deviceId: { exact: want.audioDeviceId } } : { ...RAW_AUDIO },
      video: false,
    });
  } catch (e) {
    if (!want.audioDeviceId) throw e;
    warn(`Wybrany mikrofon jest niedostępny (${e.name}), używam domyślnego.`);
    want.audioDeviceId = null;
    s = await navigator.mediaDevices.getUserMedia({ audio: { ...RAW_AUDIO }, video: false });
  }
  S.audioTrack = s.getAudioTracks()[0];
  S.audioTrack.onended = () => { warn('Mikrofon przestał działać (odłączony?).'); changed(); };
  startMeter();
  // to, co Safari faktycznie ustawiło („?” = Safari nie podaje tej wartości)
  const st = S.audioTrack.getSettings();
  const got = ['echoCancellation', 'noiseSuppression', 'autoGainControl', 'sampleRate']
    .map((k) => `${k}=${st[k] ?? '?'}`).join(', ');
  log('info', `mikrofon: ${S.audioTrack.label} (${got})`);
}

export async function refreshDevices() {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    S.devices = all.filter((d) => d.kind === 'videoinput').map((d) => ({ deviceId: d.deviceId, label: d.label || 'Kamera' }));
    S.mics = all.filter((d) => d.kind === 'audioinput').map((d) => ({ deviceId: d.deviceId, label: d.label || 'Mikrofon' }));
  } catch {}
}

export async function switchMic(deviceId) {
  want.audioDeviceId = deviceId || null;
  try {
    await getAudio();
  } catch (e) {
    return warn(`Nie udało się włączyć mikrofonu: ${e.name}: ${e.message}`);
  }
  if (want.audioDeviceId) localStorage.setItem('mic', JSON.stringify({ id: want.audioDeviceId, label: S.audioTrack.label }));
  else localStorage.removeItem('mic');
  // iOS mógłby przy tym zatrzymać kamerę — wtedy ją podnieś
  if (!S.videoTrack || S.videoTrack.readyState === 'ended') await openCamera();
  await refreshDevices();
  changed();
}

export async function openCamera() {
  const v = {
    width: { ideal: want.width },
    height: { ideal: want.height },
    frameRate: { ideal: want.fps },
  };
  if (want.deviceId) v.deviceId = { exact: want.deviceId };
  else v.facingMode = { ideal: want.facing };

  // iOS pozwala na jedną kamerę naraz — zamknij starą przed otwarciem nowej.
  const old = S.videoTrack;
  if (old) { old.onended = null; old.stop(); }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: false });
  } catch (e) {
    log('error', `getUserMedia(video) nie powiodło się: ${e.name}: ${e.message} — próbuję z domyślnymi ustawieniami`);
    stream = await navigator.mediaDevices.getUserMedia({ video: want.deviceId ? { deviceId: { exact: want.deviceId } } : { facingMode: want.facing }, audio: false });
  }
  const track = stream.getVideoTracks()[0];
  S.videoTrack = track;
  track.onended = () => warn('Kamera przestała działać (track ended).');
  track.onmute = () => { warn('Obraz z kamery wstrzymany (Safari w tle albo zablokowany ekran?).'); sendState(); };
  track.onunmute = () => { S.signal?.send({ type: 'info', msg: 'Obraz z kamery wznowiony.' }); resumePreview('unmute'); sendState(); };

  // ponownie zastosuj ustawienia zoom/ostrość itd., jeśli nowa kamera je obsługuje
  const caps = track.getCapabilities ? track.getCapabilities() : {};
  const reapply = {};
  for (const [k, val] of Object.entries(advanced)) if (k in caps) reapply[k] = val;
  if (Object.keys(reapply).length) {
    try { await track.applyConstraints({ advanced: [reapply] }); } catch {}
  }

  showPreview(track);

  // iOS potrafi zakończyć mikrofon przy ponownym getUserMedia
  if (!S.audioTrack || S.audioTrack.readyState === 'ended') {
    try { await getAudio(); } catch (e) { warn(`Brak mikrofonu: ${e.name}: ${e.message}`); }
  }

  await refreshDevices();

  const sender = S.pc?.getSenders().find((s) => s.track?.kind === 'video' || s.__video);
  if (sender) {
    await sender.replaceTrack(track);
    tunePreview();
  }
  const st = track.getSettings();
  log('info', `kamera: ${track.label} ${st.width}x${st.height} @${st.frameRate}`);
  changed();
}

export function capsSnapshot() {
  if (!S.videoTrack?.getCapabilities) return {};
  const c = S.videoTrack.getCapabilities();
  const out = {};
  for (const k of CAP_KEYS) if (k in c) out[k] = c[k];
  return out;
}

export function settingsSnapshot() {
  if (!S.videoTrack) return {};
  const s = S.videoTrack.getSettings();
  const out = {};
  for (const [k, v] of Object.entries(s)) if (typeof v !== 'object' || Array.isArray(v)) out[k] = v;
  return out;
}

export async function applyLive(key, value) {
  if (!S.videoTrack || !LIVE_KEYS.includes(key)) return;
  const c = { [key]: value };
  // ręczna ostrość/ekspozycja wymaga trybu manual
  if (key === 'focusDistance') c.focusMode = 'manual';
  if (key === 'exposureTime' || key === 'iso') c.exposureMode = 'manual';
  if (key === 'colorTemperature') c.whiteBalanceMode = 'manual';
  try {
    await S.videoTrack.applyConstraints({ advanced: [c] });
    Object.assign(advanced, c);
  } catch (e) {
    warn(`Nie udało się ustawić ${key}: ${e.name}: ${e.message}`);
  }
  sendState();
}
