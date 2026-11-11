// Wspólny stan pulpitu + pochodne odczyty stanu telefonu.
import { loadJSON } from '../shared/dom.js';
import { lensKind } from './constants.js';

export const S = {
  signal: null,
  pc: null, // RTCPeerConnection podglądu
  pendingIce: [],
  reofferTimer: null,
  phonePresent: false,
  phone: null, // ostatni stan z telefonu
  stateAt: 0, // kiedy przyszedł
  stateElapsedAt: 0, // czas nagrania w chwili stanu
  recPendingUntil: 0, // czekamy na potwierdzenie start/stop
  levelDecay: 0, // opadający wskaźnik dźwięku
  sheet: null, // 'fmt' | 'ctl' | 'lens' | 'takes' | 'log' | null
  detailTile: null, // id kafelka otwartego w szczegółach
  uploads: {}, // id → { pct } — ujęcia w trakcie wysyłania na komputer
  downloadDir: null, // folder na komputerze; null = jeszcze niewybrany
  suggestedDir: '',
};

// przełączniki widoku (zapamiętane w przeglądarce)
export const view = Object.assign({ grid: true, cross: false, mirror: false }, loadJSON('deskView'));
export const saveView = () => localStorage.setItem('deskView', JSON.stringify(view));

// telefon nie przysłał stanu od 5 s
export const stale = () => !S.phone || Date.now() - S.stateAt > 5000;
export const isRecording = () => !!S.phone?.recording;
export const isBusy = () => !!(S.phone?.recording || S.phone?.recStarting);

// bieżąca wartość ustawienia kamery (zoom, latarka…)
export function liveValue(k) {
  const set = S.phone?.settings || {};
  return k in set ? set[k] : S.phone?.advanced?.[k];
}

export function facing() {
  const fm = S.phone?.settings?.facingMode;
  if (fm === 'user' || fm === 'environment') return fm;
  return lensKind(S.phone?.camera?.label) === 'front' ? 'user' : 'environment';
}
