// Podgląd z kamery na ekranie telefonu.
// Safari wstrzymuje <video> przy systemowych oknach (menu udostępniania itp.) i nie wznawia go sam
// → zamrożona klatka. Wznawiamy przy każdej okazji.
import { $ } from '../shared/dom.js';
import { log } from './log.js';

export function resumePreview(why) {
  const v = $('#localVideo');
  if (!v.srcObject || !v.paused || document.visibilityState !== 'visible') return;
  v.play()
    .then(() => { if (why !== 'openCamera') log('info', `podgląd wznowiony (${why})`); })
    .catch((e) => log('error', `Podgląd: play() nie powiodło się (${why}): ${e.name}: ${e.message}`));
}

export function showPreview(track) {
  $('#localVideo').srcObject = new MediaStream([track]);
  resumePreview('openCamera');
}

export function initPreview() {
  $('#localVideo').addEventListener('pause', () => setTimeout(() => resumePreview('pause'), 300));
  window.addEventListener('focus', () => resumePreview('focus'));
}
