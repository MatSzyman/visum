// Spacja steruje nagrywaniem. Escape zamyka otwarty panel.
import { $ } from '../shared/dom.js';
import { S } from './state.js';
import { toggleRecord } from './recording.js';
import { closeSheet } from './sheets.js';
import { showTiles } from './tiles.js';

export function initKeyboard() {
  // kliknięty przycisk nie zatrzymuje fokusu — spacja ma zawsze sterować nagrywaniem
  $('#screen').addEventListener('click', (e) => e.target.closest('button')?.blur());

  document.addEventListener('keydown', (e) => {
    const a = document.activeElement;
    if (a?.tagName === 'INPUT' && a.type !== 'range') return;
    if (a?.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) toggleRecord(); }
    else if (e.key === 'Escape') { if (S.detailTile) showTiles(); else closeSheet(); }
  });
}
