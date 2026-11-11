// Podgląd na komputer przez WebRTC (telefon wysyła ofertę, pulpit odpowiada).
import { S } from './state.js';
import { log } from './log.js';
import { updateStatus } from './status.js';

export function closePeer() {
  if (S.pc) { try { S.pc.close(); } catch {} }
  S.pc = null;
  S.pendingIce = [];
  updateStatus();
}

export async function startPeer() {
  if (!S.videoTrack) return;
  closePeer();
  const p = new RTCPeerConnection({ iceServers: [] });
  S.pc = p;
  const sender = p.addTrack(S.videoTrack, new MediaStream([S.videoTrack]));
  sender.__video = true;
  p.onicecandidate = (e) => { if (e.candidate) S.signal.send({ type: 'ice', candidate: e.candidate.toJSON() }); };
  p.onconnectionstatechange = () => {
    updateStatus();
    if (p.connectionState === 'connected') tunePreview();
    if (p.connectionState === 'failed') log('error', 'WebRTC: połączenie podglądu nieudane');
  };
  const offer = await p.createOffer();
  await p.setLocalDescription(offer);
  S.signal.send({ type: 'offer', sdp: p.localDescription.toJSON ? p.localDescription.toJSON() : p.localDescription });
}

// Podgląd ograniczony do ~720p — nagranie ma pełną jakość, a Wi-Fi się nie dławi.
// Wywołania kolejkowane: równoległe get/setParameters się gryzą.
let tuning = Promise.resolve();
export function tunePreview() {
  tuning = tuning.then(tunePreviewNow, tunePreviewNow);
  return tuning;
}

async function tunePreviewNow() {
  const pc = S.pc;
  const sender = pc?.getSenders().find((s) => s.__video || s.track?.kind === 'video');
  if (!sender || !S.videoTrack || pc.signalingState === 'closed') return;
  const st = S.videoTrack.getSettings();
  const short = Math.min(st.width || 1280, st.height || 720);
  const build = (withPref) => {
    const params = sender.getParameters();
    if (!params.encodings || !params.encodings.length) return null;
    params.encodings[0].scaleResolutionDownBy = Math.max(1, short / 720);
    params.encodings[0].maxBitrate = 3_000_000;
    params.encodings[0].maxFramerate = 30;
    // do kadrowania ostrość obrazu jest ważniejsza niż płynność
    if (withPref) params.degradationPreference = 'maintain-resolution';
    return params;
  };
  // getParameters() i setParameters() muszą iść bezpośrednio po sobie; przy wyścigu ponów raz.
  // Wersja bez degradationPreference — na wypadek, gdyby Safari go nie przyjęło.
  let lastErr = null;
  for (const withPref of [true, true, false]) {
    try {
      const params = build(withPref);
      if (!params) return;
      await sender.setParameters(params);
      return;
    } catch (e) {
      lastErr = e;
    }
  }
  log('warn', `setParameters: ${lastErr.name}: ${lastErr.message}`);
}

export async function onAnswer(sdp) {
  if (!S.pc) return;
  await S.pc.setRemoteDescription(sdp);
  for (const c of S.pendingIce) { try { await S.pc.addIceCandidate(c); } catch {} }
  S.pendingIce = [];
  tunePreview();
}

export async function onIce(candidate) {
  if (!S.pc) return;
  if (!S.pc.remoteDescription) { S.pendingIce.push(candidate); return; }
  try { await S.pc.addIceCandidate(candidate); } catch (e) { log('warn', `addIceCandidate: ${e.message}`); }
}
