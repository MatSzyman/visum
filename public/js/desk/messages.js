// Wiadomości od serwera i telefonu.
import { S } from './state.js';
import { addLog, banner, clearBanner, phoneIssue } from './log.js';
import { closePeer, requestOffer, onOffer, onIce } from './peer.js';
import { renderRec } from './recording.js';
import { renderControls } from './sheets.js';
import { renderTakes, captureThumb } from './takes.js';
import { onUpload, clearUploads } from './downloads.js';
import { renderStatus, renderCaptureInfo, setLevel } from './status.js';

function onPhoneState(s) {
  const wasRecording = S.phone?.recording;
  S.phone = s;
  S.stateAt = Date.now();
  S.stateElapsedAt = s.recElapsed;
  S.phonePresent = true;
  if (s.recording !== wasRecording && wasRecording !== undefined) {
    S.recPendingUntil = 0;
    addLog(s.recording ? '● Nagrywanie rozpoczęte' : '■ Nagrywanie zatrzymane', s.recording ? 'rec' : 'info');
    if (!s.recording) captureThumb();
  }
  renderRec();
  renderControls();
  renderTakes();
  renderCaptureInfo();
  if (s.camera?.muted) phoneIssue('Obraz z kamery jest wstrzymany. Czy Safari na iPhonie jest na wierzchu, a ekran włączony?');
  else if (s.visible === 'hidden') phoneIssue('Safari na iPhonie jest w tle. Wróć do niego, inaczej kamera nie działa.');
  else phoneIssue(null);
}

export async function onSignal(msg) {
  try {
    switch (msg.type) {
      case 'welcome':
        S.phonePresent = msg.peer;
        if (S.phonePresent) requestOffer();
        break;
      case 'peer':
        if (msg.role !== 'phone') break;
        S.phonePresent = msg.connected;
        if (msg.connected) {
          addLog('Telefon połączony');
          clearBanner();
          requestOffer();
        } else {
          addLog('Telefon rozłączony', 'warn');
          clearUploads();
          closePeer();
          if (S.phone?.recording) phoneIssue('Utracono połączenie z telefonem w trakcie nagrywania! Sprawdź iPhone\'a.');
        }
        break;
      case 'offer':
        await onOffer(msg.sdp);
        break;
      case 'ice':
        await onIce(msg.candidate);
        break;
      case 'state':
        onPhoneState(msg);
        break;
      case 'warn':
        addLog(msg.msg, 'error');
        banner(msg.msg, 'error');
        break;
      case 'info':
        addLog(msg.msg);
        break;
      case 'upload':
        onUpload(msg);
        break;
      case 'level':
        setLevel(msg.v);
        break;
    }
  } catch (e) {
    addLog(`Błąd (${msg.type}): ${e.message}`, 'error');
  }
  renderStatus();
}
