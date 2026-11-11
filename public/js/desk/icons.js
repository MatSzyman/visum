// Ikony: symbole z desk.html (<symbol id="i-…">) i rysowana ikona wyspy aparatów.

export function svgIcon(id) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', `#${id}`);
  s.append(u);
  return s;
}

// wyspa aparatów: trzy obiektywy w trójkącie; używane przez tryb (lit) na żółto
export function islandIcon(lit = []) {
  const lens = (k, cx, cy) => `<circle cx="${cx}" cy="${cy}" r="3.9" class="${lit.includes(k) ? 'lit' : ''}"/>`;
  const span = document.createElement('span');
  span.className = 'island-ico';
  span.innerHTML = `<svg viewBox="0 0 28 28"><rect x="1.5" y="1.5" width="25" height="25" rx="7.5"/>${lens('wide', 9, 9)}${lens('uw', 9, 19.5)}${lens('tele', 19.5, 14.2)}</svg>`;
  return span;
}
