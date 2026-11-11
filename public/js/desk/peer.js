// Odbiór podglądu z telefonu przez WebRTC (telefon wysyła ofertę, pulpit odpowiada).
import { $ } from '../shared/dom.js';
import { S } from './state.js';
import { addLog } from './log.js';
import { renderStatus } from './status.js';

export function closePeer() {
  if (S.pc) { try { S.pc.close(); } catch {} }
  S.pc = null;
  S.pendingIce = [];
  $('#remoteVideo').srcObject = null;
  renderStatus();
}

export function requestOffer() {
  if (!S.phonePresent) return;
  S.signal.send({ type: 'request-offer' });
}

export async function onOffer(sdp) {
  closePeer();
  const p = new RTCPeerConnection({ iceServers: [] });
  S.pc = p;
  p.ontrack = (e) => {
    const v = $('#remoteVideo');
    v.srcObject = e.streams[0] || new MediaStream([e.track]);
    v.play().catch(() => {});
  };
  p.onicecandidate = (e) => { if (e.candidate) S.signal.send({ type: 'ice', candidate: e.candidate.toJSON() }); };
  p.onconnectionstatechange = () => {
    renderStatus();
    clearTimeout(S.reofferTimer);
    if (p !== S.pc) return;
    if (p.connectionState === 'failed' || p.connectionState === 'disconnected') {
      S.reofferTimer = setTimeout(() => {
        if (S.pc === p && p.connectionState !== 'connected') {
          addLog('Podgląd zerwany — łączę ponownie', 'warn');
          requestOffer();
        }
      }, p.connectionState === 'failed' ? 500 : 4000);
    }
  };
  await p.setRemoteDescription(sdp);
  const answer = await p.createAnswer();
  await p.setLocalDescription(answer);
  S.signal.send({ type: 'answer', sdp: p.localDescription.toJSON ? p.localDescription.toJSON() : p.localDescription });
  for (const c of S.pendingIce) { try { await p.addIceCandidate(c); } catch {} }
  S.pendingIce = [];
}

export async function onIce(c) {
  if (!S.pc || !S.pc.remoteDescription) { S.pendingIce.push(c); return; }
  try { await S.pc.addIceCandidate(c); } catch {}
}
