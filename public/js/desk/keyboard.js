// Skróty klawiszowe: spacja nagrywanie, G siatka, M lustro, F pełny ekran, L dziennik, Esc zamknij.
import { $ } from '../shared/dom.js';
import { S } from './state.js';
import { toggleRecord } from './recording.js';
import { toggleSheet, closeSheet } from './sheets.js';
import { showTiles } from './tiles.js';
import { toggleView, toggleFullscreen } from './viewfinder.js';

export function initKeyboard() {
  // kliknięty przycisk nie zatrzymuje fokusu — spacja ma zawsze sterować nagrywaniem
  $('#screen').addEventListener('click', (e) => e.target.closest('button')?.blur());

  document.addEventListener('keydown', (e) => {
    const a = document.activeElement;
    if (a?.tagName === 'INPUT' && a.type !== 'range') return;
    if (a?.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); toggleRecord(); }
    else if (e.key === 'Escape') { if (S.detailTile) showTiles(); else closeSheet(); }
    else if (e.key === 'g' || e.key === 'G') toggleView('grid');
    else if (e.key === 'm' || e.key === 'M') toggleView('mirror');
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    else if (e.key === 'l' || e.key === 'L') toggleSheet('log');
  });
}
