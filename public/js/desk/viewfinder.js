// Kadr i „telefon” na ekranie: skalowanie do okna, siatka/środek/lustro, pełny ekran.
import { $ } from '../shared/dom.js';
import { view, saveView } from './state.js';
import { renderTiles } from './tiles.js';
import { renderCaptureInfo } from './status.js';

// ekran projektowany w punktach iPhone'a (428×900 z obudową), skalowany do okna
export function fitDevice() {
  const s = Math.min((innerHeight - 24) / 900, (innerWidth - 24) / 428);
  $('#device').style.setProperty('--s', Math.max(0.3, s).toFixed(4));
}

export function applyView() {
  $('#grid').classList.toggle('hidden', !view.grid);
  $('#cross').classList.toggle('hidden', !view.cross);
  $('#remoteVideo').classList.toggle('mirror', !!view.mirror);
  fitOverlays();
}

export function toggleView(k) {
  view[k] = !view[k];
  saveView();
  applyView();
  renderTiles();
}

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else $('#stage').requestFullscreen?.();
}

// dopasuj nakładki do faktycznego kadru (wideo jest „contain”)
export function fitOverlays() {
  const v = $('#remoteVideo');
  const stage = $('#stage');
  const sw = stage.clientWidth, sh = stage.clientHeight;
  let w = sw, h = sh;
  if (v.videoWidth) {
    const scale = Math.min(sw / v.videoWidth, sh / v.videoHeight);
    w = v.videoWidth * scale; h = v.videoHeight * scale;
  }
  for (const o of [$('#grid'), $('#cross')]) {
    Object.assign(o.style, { width: `${w}px`, height: `${h}px`, left: `${(sw - w) / 2}px`, top: `${(sh - h) / 2}px` });
  }
  renderCaptureInfo();
}

export function initViewfinder() {
  addEventListener('resize', fitDevice);
  fitDevice();
  $('#remoteVideo').addEventListener('resize', fitOverlays);
  $('#remoteVideo').addEventListener('loadedmetadata', fitOverlays);
  document.addEventListener('fullscreenchange', fitOverlays);
  new ResizeObserver(fitOverlays).observe($('#stage'));
}
