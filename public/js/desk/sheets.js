// Szuflady (HD · 30, kafelki, obiektywy, ujęcia, dziennik): otwieranie, zamykanie, odświeżanie zawartości.
import { $ } from '../shared/dom.js';
import { S, isBusy, facing } from './state.js';
import { renderTop, renderFmtSheet } from './top-bar.js';
import { renderZoom, renderLens } from './lenses.js';
import { renderTiles, renderDetail, showTiles } from './tiles.js';

const SHEETS = { fmt: '#fmtSheet', ctl: '#ctlSheet', lens: '#lensSheet', takes: '#takesSheet', log: '#logSheet' };

// odśwież wszystko, co zależy od ustawień kamery
export function renderControls() {
  renderTop();
  renderZoom();
  renderLens();
  renderFmtSheet();
  if (S.detailTile) renderDetail(); else renderTiles();
}

export function toggleSheet(name) {
  if (S.sheet === name) closeSheet(); else openSheet(name);
}

export function openSheet(name) {
  if (name === 'fmt' && (!S.phone || isBusy())) return;
  if (name === 'lens' && (!S.phone || facing() !== 'environment')) return;
  closeSheet();
  S.sheet = name;
  $('#scrim').classList.remove('hidden');
  $(SHEETS[name]).classList.remove('hidden');
  if (name === 'ctl') showTiles();
  renderControls();
}

export function closeSheet() {
  S.sheet = null;
  S.detailTile = null;
  for (const id of Object.values(SHEETS)) $(id).classList.add('hidden');
  $('#scrim').classList.add('hidden');
  renderTop();
}

export function initSheets() {
  $('#scrim').addEventListener('click', closeSheet);
}
