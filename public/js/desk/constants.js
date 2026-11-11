// Stałe pulpitu: formaty, etykiety, kafelki, tryby tylnej kamery.

export const RES = [
  { w: 1280, h: 720, short: '720p' },
  { w: 1920, h: 1080, short: 'HD' },
  { w: 2560, h: 1440, short: '1440p' },
  { w: 3840, h: 2160, short: '4K' },
];
export const FPS = [24, 25, 30, 60];
export const BITRATES = [6_000_000, 12_000_000, 20_000_000, 35_000_000];

export const LIVE_LABEL = {
  zoom: 'Zoom',
  torch: 'Latarka',
  focusMode: 'Tryb ostrości',
  focusDistance: 'Odległość ostrzenia',
  exposureMode: 'Tryb ekspozycji',
  exposureCompensation: 'Korekta ekspozycji',
  exposureTime: 'Czas naświetlania',
  iso: 'ISO',
  whiteBalanceMode: 'Tryb balansu bieli',
  colorTemperature: 'Temperatura barwowa',
  brightness: 'Jasność',
  contrast: 'Kontrast',
  saturation: 'Nasycenie',
  sharpness: 'Wyostrzenie',
};
export const MODE_PL = { continuous: 'Auto', 'single-shot': 'Jednorazowo', manual: 'Ręcznie', none: 'Brak' };

export const NA_SAFARI = 'Safari na tym iPhonie tego nie udostępnia';

// Kafelki pod „⌃”. keys: ustawienia kamery w szczegółach kafelka; view: przełącznik widoku pulpitu; off: wyłączone.
export const TILES = [
  { id: 'torch', label: 'LATARKA', icon: 'i-bolt', keys: ['torch'], fill: true },
  { id: 'exposure', label: 'EKSPOZYCJA', icon: 'i-exposure', keys: ['exposureCompensation', 'exposureMode', 'exposureTime', 'iso'] },
  { id: 'focus', label: 'OSTROŚĆ', icon: 'i-focus', keys: ['focusMode', 'focusDistance'] },
  { id: 'wb', label: 'BALANS BIELI', icon: 'i-wb', keys: ['whiteBalanceMode', 'colorTemperature'] },
  { id: 'zoom', label: 'ZOOM', icon: 'i-zoom', keys: ['zoom'] },
  { id: 'image', label: 'OBRAZ', icon: 'i-sliders', keys: ['brightness', 'contrast', 'saturation', 'sharpness'] },
  { id: 'mic', label: 'MIKROFON', icon: 'i-mic' },
  { id: 'grid', label: 'SIATKA', icon: 'i-grid', view: 'grid' },
  { id: 'cross', label: 'ŚRODEK', icon: 'i-cross', view: 'cross' },
  { id: 'mirror', label: 'LUSTRO', icon: 'i-mirror', view: 'mirror' },
  { id: 'slomo', label: 'SLO-MO', icon: 'i-slomo', off: 'Slow-mo jest na razie wyłączone' },
  { id: 'cinema', label: 'KINOWY', icon: 'i-cinema', off: 'Tryb kinowy jest na razie wyłączony' },
];

// Tryby tylnej kamery, jakie Safari na iPhonie zgłasza jako osobne „kamery”.
// lit = które obiektywy na ikonie wyspy podświetlić.
export const LENS = {
  triple: { name: 'Potrójny', full: 'Potrójny', desc: 'łączy .5× · 1× · tele', lit: ['uw', 'wide', 'tele'] },
  dualwide: { name: 'Podw. szer.', full: 'Podwójny szeroki', desc: 'łączy .5× · 1×', lit: ['uw', 'wide'] },
  dual: { name: 'Podwójny', full: 'Podwójny', desc: 'łączy 1× · tele', lit: ['wide', 'tele'] },
  uw: { name: 'Ultraszer.', full: 'Ultraszerokokątny', desc: '.5×', lit: ['uw'] },
  wide: { name: 'Szeroki', full: 'Szerokokątny (główny)', desc: '1×', lit: ['wide'] },
  tele: { name: 'Tele', full: 'Teleobiektyw', desc: 'zbliżenie optyczne', lit: ['tele'] },
  other: { name: 'Inny', full: 'Inny', desc: '', lit: [] },
};
export const LENS_ORDER = ['triple', 'dualwide', 'dual', 'uw', 'wide', 'tele', 'other'];

// rodzaj kamery po nazwie zgłoszonej przez Safari (po angielsku albo po polsku)
export function lensKind(label = '') {
  if (/front|przedni/i.test(label)) return 'front';
  if (/lidar|depth|głęb/i.test(label)) return 'other';
  if (/ultra/i.test(label)) return 'uw';
  if (/tele/i.test(label)) return 'tele';
  if (/triple|potr/i.test(label)) return 'triple';
  if (/(dual|podw).*(wide|szerok)|(wide|szerok).*(dual|podw)/i.test(label)) return 'dualwide';
  if (/dual|podw/i.test(label)) return 'dual';
  return 'wide';
}
