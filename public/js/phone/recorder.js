// Nagrywanie (MediaRecorder). Kawałek co sekundę trafia do IndexedDB, więc przerwane nagranie da się odzyskać.
import { fmtDuration } from '../shared/format.js';
import { S, want } from './state.js';
import { log, warn } from './log.js';
import * as store from './store.js';
import { refreshTakes } from './takes.js';
import { changed } from './status.js';

export function pickMime() {
  const list = [
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  if (!window.MediaRecorder?.isTypeSupported) return '';
  return list.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

function fileName(ext) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `ujecie_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}.${ext}`;
}

// Blokada ustawiana od razu, przed pierwszym await: dwa polecenia „nagrywaj” w krótkim odstępie
// tworzyły dwa MediaRecordery piszące do jednego ujęcia, a drugi nagrywał dalej po „stop”.
export async function startRecording() {
  if (S.recorder || S.starting) return;
  S.starting = true;
  S.stopAfterStart = false;
  try {
    await startRecordingNow();
  } finally {
    S.starting = false;
  }
  // „stop” przyszło, zanim nagrywanie zdążyło ruszyć
  if (S.stopAfterStart) { S.stopAfterStart = false; stopRecording(); }
}

async function startRecordingNow() {
  const videoTrack = S.videoTrack, audioTrack = S.audioTrack;
  if (!videoTrack || videoTrack.readyState !== 'live') return warn('Nie mogę nagrywać: kamera nie działa.');
  if (!window.MediaRecorder) return warn('Ta przeglądarka nie obsługuje nagrywania (MediaRecorder).');

  const mime = pickMime();
  const tracks = [videoTrack];
  if (audioTrack && audioTrack.readyState === 'live') tracks.push(audioTrack);
  else warn('Nagrywam BEZ dźwięku: mikrofon niedostępny.');

  const opts = { videoBitsPerSecond: want.bitrate, audioBitsPerSecond: 160_000 };
  if (mime) opts.mimeType = mime;
  let r;
  try {
    r = new MediaRecorder(new MediaStream(tracks), opts);
  } catch (e) {
    return warn(`Nie udało się uruchomić nagrywania: ${e.name}: ${e.message}`);
  }

  const actualMime = r.mimeType || mime || 'video/mp4';
  const ext = actualMime.includes('webm') ? 'webm' : 'mp4';
  const st = videoTrack.getSettings();
  const meta = {
    id: `t${Date.now()}`,
    name: fileName(ext),
    mime: actualMime,
    createdAt: Date.now(),
    size: 0,
    chunks: 0,
    complete: false,
    width: st.width,
    height: st.height,
    fps: st.frameRate,
    camera: videoTrack.label,
  };
  await store.createTake(meta);

  const local = { id: meta.id, seq: 0, writes: Promise.resolve(), startedAt: null, meta, failed: false };
  S.rec = local;
  S.recorder = r;

  r.ondataavailable = (e) => {
    if (!e.data || !e.data.size) return;
    const seq = local.seq++;
    const blob = e.data;
    local.writes = local.writes
      .then(() => store.addChunk(local.id, seq, blob))
      .catch((err) => {
        if (!local.failed) warn(`Zapis nagrania w pamięci telefonu nie powiódł się: ${err.name}: ${err.message}`);
        local.failed = true;
      });
  };
  r.onstart = () => {
    if (!local.startedAt) local.startedAt = Date.now();
    log('info', `nagrywanie start (${actualMime}, ${want.bitrate / 1e6} Mb/s)`);
    changed();
  };
  r.onerror = (e) => {
    warn(`Błąd nagrywania: ${e.error?.name || ''} ${e.error?.message || e.type}`);
  };
  r.onstop = async () => {
    const stoppedAt = Date.now();
    await local.writes;
    const durationMs = local.startedAt ? stoppedAt - local.startedAt : 0;
    if (local.seq === 0) {
      await store.deleteTake(local.id);
      warn('Nagranie jest puste, nic nie zapisano.');
    } else {
      await store.updateTake(local.id, { complete: true, durationMs });
      log('info', `nagrywanie stop: ${fmtDuration(durationMs)}, ${local.seq} kawałków`);
    }
    if (S.recorder === r) { S.recorder = null; S.rec = null; }
    await refreshTakes();
    changed();
  };

  try {
    r.start(1000); // kawałek co sekundę → zapis na bieżąco
  } catch (e) {
    S.recorder = null; S.rec = null;
    await store.deleteTake(meta.id);
    return warn(`MediaRecorder.start: ${e.name}: ${e.message}`);
  }
  // niektóre wersje Safari nie wysyłają onstart
  setTimeout(() => {
    if (S.recorder === r && r.state === 'recording' && !local.startedAt) { local.startedAt = Date.now(); changed(); }
    if (S.recorder === r && r.state !== 'recording') warn(`Nagrywanie nie wystartowało (stan: ${r.state}).`);
  }, 1500);
  changed();
}

export function stopRecording() {
  if (!S.recorder) {
    if (S.starting) S.stopAfterStart = true;
    return;
  }
  try { S.recorder.stop(); } catch (e) { warn(`MediaRecorder.stop: ${e.message}`); }
}

// przy zamykaniu strony dopisz ostatni kawałek
export function flushRecording() {
  if (S.recorder) { try { S.recorder.requestData(); } catch {} }
}
