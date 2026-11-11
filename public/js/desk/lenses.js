// Obiektywy: przycisk z wyspą aparatów (tryb tylnej kamery), lista trybów, pasek zoomu i przód/tył.
import { $, el } from '../shared/dom.js';
import { LENS, LENS_ORDER, lensKind } from './constants.js';
import { S, liveValue, isBusy, facing } from './state.js';
import { islandIcon } from './icons.js';
import { sendCmd, sendLive } from './commands.js';
import { toggleSheet, closeSheet } from './sheets.js';

function backLenses() {
  return (S.phone?.devices || [])
    .map((d) => ({ ...d, kind: lensKind(d.label) }))
    .filter((d) => d.kind !== 'front')
    .sort((a, b) => LENS_ORDER.indexOf(a.kind) - LENS_ORDER.indexOf(b.kind));
}

export function renderLens() {
  const phone = S.phone;
  const btn = $('#lensBtn');
  const back = phone && facing() === 'environment';
  const kind = lensKind(phone?.camera?.label);
  const m = LENS[kind] || LENS.wide;
  btn.classList.toggle('invisible', !back);
  btn.disabled = !back || backLenses().length < 2;
  btn.title = back ? `Tryb tylnej kamery: ${m.full}${phone.camera?.label ? ` (${phone.camera.label})` : ''}` : '';
  const key = `${back}|${kind}`;
  if (btn.dataset.key !== key) {
    btn.dataset.key = key;
    btn.replaceChildren(islandIcon(m.lit), el('span', { class: 'lens-name', text: m.name }));
  }
  renderLensSheet();
}

function renderLensSheet() {
  if (S.sheet !== 'lens') return;
  const cur = S.phone?.camera?.deviceId;
  const busy = isBusy();
  const list = backLenses();
  const key = JSON.stringify([list, cur, busy]);
  const ul = $('#lensList');
  if (ul.dataset.key === key) return;
  ul.dataset.key = key;
  ul.replaceChildren(...list.map((d) => {
    const m = LENS[d.kind];
    const b = el('button', { class: d.deviceId === cur ? 'on' : '', disabled: busy && d.deviceId !== cur },
      islandIcon(m.lit),
      el('span', { class: 'lens-text' },
        el('b', { text: m.full }),
        el('span', { text: [m.desc, d.label].filter(Boolean).join(' · ') })),
      el('span', { class: 'check', text: d.deviceId === cur ? '✓' : '' }));
    b.addEventListener('click', () => {
      if (d.deviceId !== cur) sendCmd({ action: 'camera', deviceId: d.deviceId });
      closeSheet();
    });
    return el('li', {}, b);
  }));
  $('#lensNote').textContent = busy ? 'Obiektywu nie zmienisz w trakcie nagrywania.' : 'Podwójny i potrójny to wirtualne kamery iPhone’a, które łączą kilka obiektywów.';
}

export function renderZoom() {
  const phone = S.phone;
  const row = $('#zoomRow');
  const items = [];
  if (phone) {
    const devs = phone.devices || [];
    const find = (kind) => devs.find((d) => lensKind(d.label) === kind);
    const cur = lensKind(phone.camera?.label);
    const zoomCap = phone.caps?.zoom;
    const zoom = Number(liveValue('zoom')) || 1;
    const busy = isBusy();
    if (facing() === 'user') {
      items.push({ label: '1', on: true });
    } else if (['triple', 'dual', 'dualwide'].includes(cur)) {
      // wirtualna kamera: pigułki to stopnie zoomu, które zgłasza Safari dla tej kamery
      if (zoomCap && zoomCap.max > zoomCap.min) {
        const stops = [...new Set([zoomCap.min, 1, 2, 3, 5, 8].map((v) => Math.round(v * 10) / 10))]
          .filter((v) => v >= zoomCap.min - 1e-6 && v <= zoomCap.max + 1e-6).sort((a, b) => a - b);
        const near = stops.reduce((a, b) => (Math.abs(b - zoom) < Math.abs(a - zoom) ? b : a), stops[0]);
        for (const v of stops) {
          items.push({ label: String(v).replace(/^0\./, '.'), on: v === near, act: () => sendLive('zoom', v) });
        }
      }
    } else {
      const uw = find('uw'), wide = find('wide'), tele = find('tele');
      if (uw) items.push({ label: '.5', on: cur === 'uw', disabled: busy, act: () => sendCmd({ action: 'camera', deviceId: uw.deviceId }) });
      const wideOn = cur === 'wide' && zoom < 1.5;
      items.push({
        label: '1', on: wideOn || (!uw && !tele && !wide),
        disabled: cur !== 'wide' && busy,
        act: () => (cur === 'wide' || !wide) ? (zoomCap && sendLive('zoom', 1)) : sendCmd({ action: 'camera', deviceId: wide.deviceId }),
      });
      if (cur === 'wide' && zoomCap && zoomCap.max >= 2) {
        items.push({ label: '2', on: zoom >= 1.5, act: () => sendLive('zoom', 2) });
      }
      if (tele) items.push({ label: 'T', title: 'Teleobiektyw', on: cur === 'tele', disabled: busy, act: () => sendCmd({ action: 'camera', deviceId: tele.deviceId }) });
    }
  }
  const key = JSON.stringify(items.map((i) => [i.label, i.on, i.disabled]));
  if (row.dataset.key === key) return;
  row.dataset.key = key;
  row.innerHTML = '';
  for (const it of items) {
    const b = el('button', { class: it.on ? 'on' : '', title: it.title || `${it.label}×`, disabled: !!it.disabled }, it.on ? `${it.label}×` : it.label);
    if (it.act) b.addEventListener('click', it.act);
    row.append(b);
  }
}

export function initLenses() {
  $('#lensBtn').addEventListener('click', () => toggleSheet('lens'));
  $('#flipBtn').addEventListener('click', () => {
    if (!S.phone || isBusy()) return;
    sendCmd({ action: 'camera', facing: facing() === 'user' ? 'environment' : 'user' });
  });
}
