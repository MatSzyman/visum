// Wiadomości od serwera i polecenia z pulpitu.
import { S, want } from './state.js';
import { warn } from './log.js';
import { openCamera, switchMic, applyLive } from './media.js';
import { startPeer, closePeer, onAnswer, onIce } from './peer.js';
import { startRecording, stopRecording } from './recorder.js';
import { removeTake, removeTakes } from './takes.js';
import { enqueueUploads } from './uploads.js';
import { sendState, updateStatus } from './status.js';

async function onCommand(msg) {
  switch (msg.action) {
    case 'record':
      return msg.on ? startRecording() : stopRecording();
    case 'camera': {
      if (S.recorder) return warn('Kamery, rozdzielczości i klatek nie zmienisz w trakcie nagrywania.');
      for (const k of ['deviceId', 'facing', 'width', 'height', 'fps']) if (k in msg) want[k] = msg[k];
      if ('facing' in msg && !('deviceId' in msg)) want.deviceId = null;
      try { await openCamera(); } catch (e) { warn(`Zmiana kamery nie powiodła się: ${e.name}: ${e.message}`); }
      return;
    }
    case 'mic':
      if (S.recorder) return warn('Mikrofonu nie zmienisz w trakcie nagrywania.');
      return switchMic(msg.deviceId);
    case 'bitrate':
      if (S.recorder) return warn('Jakość nagrania zmienisz po zatrzymaniu nagrywania.');
      want.bitrate = Number(msg.value) || want.bitrate;
      return sendState();
    case 'live':
      return applyLive(msg.key, msg.value);
    case 'delete': {
      const t = S.takes.find((x) => x.id === msg.id);
      if (t) await removeTake(t, false);
      return;
    }
    case 'delete-all':
      return removeTakes(msg.ids || []);
    case 'upload':
      return enqueueUploads(msg.ids);
    case 'state':
      return sendState();
  }
}

export async function onSignal(msg) {
  try {
    switch (msg.type) {
      case 'welcome':
        S.deskPresent = msg.peer;
        updateStatus();
        sendState();
        break;
      case 'peer':
        if (msg.role === 'desk') {
          S.deskPresent = msg.connected;
          if (!msg.connected) closePeer();
          updateStatus();
        }
        break;
      case 'request-offer':
        S.deskPresent = true;
        await startPeer();
        sendState();
        break;
      case 'answer':
        await onAnswer(msg.sdp);
        break;
      case 'ice':
        await onIce(msg.candidate);
        break;
      case 'cmd':
        await onCommand(msg);
        break;
    }
  } catch (e) {
    warn(`Błąd obsługi „${msg.type}”: ${e.name}: ${e.message}`);
  }
}
