// Komunikaty telefonu: konsola + terminal serwera (window.__phoneLog z early-log.js) + pulpit.
import { $ } from '../shared/dom.js';
import { S } from './state.js';

export function log(level, msg) {
  (level === 'error' ? console.error : console.log)(msg);
  window.__phoneLog(level, msg);
  if (level === 'error') $('#lastError').textContent = msg;
}

// błąd widoczny także na pulpicie (czerwony pasek)
export function warn(msg) {
  log('error', msg);
  S.signal?.send({ type: 'warn', msg, at: Date.now() });
}
