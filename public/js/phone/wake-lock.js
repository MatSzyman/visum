// Ekran telefonu nie gaśnie, dopóki strona jest na wierzchu.
import { S } from './state.js';
import { log } from './log.js';

export async function keepAwake() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      S.wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch (e) {
    log('warn', `wakeLock: ${e.message}`);
  }
}
