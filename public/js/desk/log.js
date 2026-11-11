// Dziennik (klawisz L) i pasek ostrzeżeń nad kadrem.
import { $, el } from '../shared/dom.js';
import { fitOverlays } from './viewfinder.js';

export function addLog(msg, kind = 'info') {
  const li = el('li', { class: kind }, el('time', { text: new Date().toLocaleTimeString() }), ' ', msg);
  $('#logList').prepend(li);
  while ($('#logList').children.length > 200) $('#logList').lastChild.remove();
}

let bannerTimer = null;

export function banner(msg, kind = 'warn', sticky = false) {
  const b = $('#banner');
  b.textContent = msg;
  b.className = `alert ${kind}`;
  clearTimeout(bannerTimer);
  if (!sticky) bannerTimer = setTimeout(clearBanner, 8000);
  fitOverlays();
}

export function clearBanner() {
  $('#banner').classList.add('hidden');
  fitOverlays();
}

// trwałe ostrzeżenie o stanie telefonu; znika samo, gdy problem minie
let issueShown = false;
export function phoneIssue(msg) {
  if (msg) { banner(msg, 'error', true); issueShown = true; }
  else if (issueShown) { clearBanner(); issueShown = false; }
}
