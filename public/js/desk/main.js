// Pulpit na komputerze: podgląd z iPhone'a + sterowanie, w wyglądzie Aparatu z iPhone'a.
// Jedyne miejsce z kodem wykonywanym przy starcie — pozostałe moduły tylko eksportują funkcje.
import { $ } from '../shared/dom.js';
import { Signal } from '../shared/signal.js';
import { S } from './state.js';
import { addLog, banner } from './log.js';
import { closePeer } from './peer.js';
import { renderRec, initRecording, startTicker } from './recording.js';
import { initTopBar } from './top-bar.js';
import { initLenses } from './lenses.js';
import { initTiles } from './tiles.js';
import { renderControls, initSheets } from './sheets.js';
import { renderTakes, initTakes } from './takes.js';
import { renderFolder, initDownloads } from './downloads.js';
import { renderStatus } from './status.js';
import { applyView, initViewfinder } from './viewfinder.js';
import { initKeyboard } from './keyboard.js';
import { onSignal } from './messages.js';
import { initWindowControls } from './window-controls.js';

initViewfinder();
initLenses();
initTopBar();
initTiles();
initSheets();
initDownloads();
initTakes();
applyView();
initRecording();
initKeyboard();
initWindowControls();
startTicker();

fetch('/info').then((r) => r.json()).then((i) => {
  $('#phoneUrl').textContent = i.phoneUrl;
  $('#logPhoneUrl').textContent = i.phoneUrl;
  S.downloadDir = i.downloadDir || null;
  S.suggestedDir = i.suggestedDir || '';
  renderFolder();
}).catch(() => {});

S.signal = new Signal('desk', onSignal, (st) => {
  if (st === 'open') addLog('Połączono z serwerem');
  if (st === 'closed') { S.phonePresent = false; closePeer(); }
  if (st === 'replaced') banner('Pulpit otwarto w innej karcie, ta karta jest nieaktywna.', 'warn', true);
  renderStatus();
});
renderStatus();
renderRec();
renderControls();
renderTakes();
