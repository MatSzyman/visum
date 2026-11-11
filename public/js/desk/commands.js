// Polecenia do telefonu.
import { S } from './state.js';

export function sendCmd(obj) {
  S.signal.send({ type: 'cmd', ...obj });
}

function throttle(fn, ms) {
  let last = 0, timer = null, lastArgs;
  return (...args) => {
    lastArgs = args;
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
    else { clearTimeout(timer); timer = setTimeout(() => { last = Date.now(); fn(...lastArgs); }, ms - (now - last)); }
  };
}

// ustawienia na żywo (suwaki) — najwyżej co 80 ms
export const sendLive = throttle((key, value) => sendCmd({ action: 'live', key, value }), 80);
