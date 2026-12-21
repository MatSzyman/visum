// Kadr i „telefon” na ekranie: skalowanie do okna, siatka/środek/lustro, pełny ekran.
import { $ } from '../shared/dom.js';
import { view, saveView } from './state.js';
import { renderTiles } from './tiles.js';
import { renderCaptureInfo } from './status.js';

// Układ okna aplikacji desktopowej (te same liczby ma desktop/main.js): telefon 428×900 plus margines 10
// z lewej, u góry i na dole oraz pas 36 z prawej na przyciski okna.
export const APP_W = 474, APP_H = 920, APP_MARGIN = 10;

// ekran projektowany w punktach iPhone'a (428×900 z obudową), skalowany do okna
export function fitDevice() {
  const dev = $('#device').style;
  if (document.documentElement.classList.contains('in-app')) {
    // okno aplikacji ma zawsze te same proporcje; skala = procent rozmiaru okna
    const s = Math.min(innerWidth / APP_W, innerHeight / APP_H);
    dev.setProperty('--s', s.toFixed(4));
    dev.setProperty('--ox', `${(APP_MARGIN * s).toFixed(2)}px`);
    dev.setProperty('--oy', `${(APP_MARGIN * s).toFixed(2)}px`);
    return;
  }
  const s = Math.min((innerHeight - 24) / 900, (innerWidth - 24) / 428);
  dev.setProperty('--s', Math.max(0.3, s).toFixed(4));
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
  $('#stage').addEventListener('dblclick', (e) => {
    if (!e.target.closest('button, input, select, .sheet')) toggleFullscreen();
  });
  document.addEventListener('fullscreenchange', fitOverlays);
  new ResizeObserver(fitOverlays).observe($('#stage'));
}
