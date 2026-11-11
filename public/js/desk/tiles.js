// Kafelki pod „⌃” i ich szczegóły (suwaki/przełączniki ustawień kamery, wybór mikrofonu).
import { $, el } from '../shared/dom.js';
import { TILES, LIVE_LABEL, MODE_PL, NA_SAFARI } from './constants.js';
import { S, view, saveView, liveValue, isBusy } from './state.js';
import { svgIcon } from './icons.js';
import { sendCmd, sendLive } from './commands.js';
import { applyView } from './viewfinder.js';
import { drawLevel } from './status.js';

let detailKey = '';

function controlUsable(c) {
  if (typeof c === 'boolean') return true;
  if (Array.isArray(c)) return c.length >= 1;
  return !!(c && typeof c === 'object' && 'max' in c && c.max > c.min);
}

function tileAvailable(t) {
  const caps = S.phone?.caps || {};
  if (t.off) return false;
  if (t.keys) return t.keys.some((k) => k in caps && controlUsable(caps[k]));
  return true;
}

function tileOn(t) {
  if (t.view) return !!view[t.view];
  if (t.id === 'torch') return !!liveValue('torch');
  return false;
}

export function renderTiles() {
  if (S.sheet !== 'ctl' || S.detailTile) return;
  $('#tiles').replaceChildren(...TILES.map((t) => {
    const ok = tileAvailable(t);
    const c = el('div', { class: 'c' }, svgIcon(t.icon));
    if (t.id === 'mic') c.append(el('div', { class: 'meter-ring' }, el('span', { id: 'tileMeter' })));
    const b = el('button', {
      class: `tile${tileOn(t) ? ' on' : ''}${t.fill ? ' fill' : ''}`,
      disabled: !ok,
      title: t.off || (ok ? null : NA_SAFARI),
    }, c, el('span', { class: 'l', text: t.label }));
    b.addEventListener('click', () => onTile(t));
    return b;
  }));
  drawLevel();
}

function onTile(t) {
  if (t.view) {
    view[t.view] = !view[t.view];
    saveView();
    applyView();
    renderTiles();
    return;
  }
  if (t.id === 'torch') { sendLive('torch', !liveValue('torch')); return; }
  S.detailTile = t.id;
  detailKey = '';
  renderDetail();
}

export function showTiles() {
  S.detailTile = null;
  $('#detail').classList.add('hidden');
  $('#tiles').classList.remove('hidden');
  renderTiles();
}

export function renderDetail() {
  if (S.sheet !== 'ctl' || !S.detailTile) return;
  const t = TILES.find((x) => x.id === S.detailTile);
  $('#tiles').classList.add('hidden');
  $('#detail').classList.remove('hidden');
  $('#detailTitle').textContent = t.label;

  const phone = S.phone;
  const caps = phone?.caps || {};
  const key = JSON.stringify([S.detailTile, t.keys ? t.keys.map((k) => caps[k]) : [phone?.mics, phone?.mic?.chosen, phone?.mic?.label, isBusy()]]);
  if (key !== detailKey) {
    detailKey = key;
    $('#detailBody').replaceChildren(...(t.id === 'mic' ? micControls() : liveControls(t.keys, caps)));
  }
  updateDetailValues();
}

function fmtVal(k, v) {
  if (typeof v === 'number') {
    if (k === 'zoom') return `${v.toFixed(1)}×`;
    if (k === 'exposureCompensation') return (v > 0 ? '+' : '') + v.toFixed(1) + ' EV';
    if (k === 'colorTemperature') return `${Math.round(v)} K`;
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  }
  if (typeof v === 'string') return MODE_PL[v] || v;
  return String(v);
}

function segBtn(text, value, act) {
  const b = el('button', { 'data-value': JSON.stringify(value) }, text);
  b.addEventListener('click', act);
  return b;
}

function liveControls(keys, caps) {
  const out = [];
  for (const k of keys) {
    if (!(k in caps) || !controlUsable(caps[k])) continue;
    const c = caps[k];
    const label = LIVE_LABEL[k] || k;
    if (k === 'torch' || typeof c === 'boolean' || (Array.isArray(c) && c.every((x) => typeof x === 'boolean'))) {
      out.push(el('div', { class: 'ctl' }, el('div', { class: 'ctl-label', text: label }),
        el('div', { class: 'seg', 'data-key': k, 'data-kind': 'bool' },
          segBtn('Wył.', false, () => sendLive(k, false)), segBtn('Wł.', true, () => sendLive(k, true)))));
    } else if (Array.isArray(c)) {
      if (c.length < 2) continue;
      out.push(el('div', { class: 'ctl' }, el('div', { class: 'ctl-label', text: label }),
        el('div', { class: 'seg', 'data-key': k, 'data-kind': 'enum' }, c.map((m) => segBtn(MODE_PL[m] || m, m, () => sendLive(k, m))))));
    } else {
      const input = el('input', { type: 'range', min: c.min, max: c.max, step: c.step || (c.max - c.min) / 100, 'data-key': k });
      const o = el('output', { text: '' });
      input.addEventListener('pointerdown', () => { input.dataset.dragging = '1'; });
      input.addEventListener('pointerup', () => { delete input.dataset.dragging; });
      input.addEventListener('input', () => { o.textContent = fmtVal(k, Number(input.value)); sendLive(k, Number(input.value)); });
      out.push(el('div', { class: 'ctl' }, el('div', { class: 'ctl-label' }, label, o), input));
    }
  }
  out.push(el('p', { class: 'ctl-hint', text: 'Te ustawienia działają też w trakcie nagrywania.' }));
  return out;
}

function micControls() {
  const phone = S.phone;
  const busy = isBusy();
  const chosen = phone?.mic?.chosen || '';
  const autoLabel = !chosen && phone?.mic?.label ? `Domyślny (teraz: ${phone.mic.label})` : 'Domyślny (wybiera iPhone)';
  const opts = [{ id: '', label: autoLabel }, ...(phone?.mics || []).map((m) => ({ id: m.deviceId, label: m.label }))];
  return [
    el('div', { class: 'ctl' }, el('div', { class: 'ctl-label', text: 'Poziom dźwięku' }), el('div', { class: 'level' }, el('span', { id: 'detailMeter' }))),
    el('div', { class: 'ctl' }, el('div', { class: 'ctl-label', text: 'Mikrofon' }),
      el('div', { class: 'seg col' }, opts.map((o) => {
        const b = el('button', { class: o.id === chosen ? 'on' : '', disabled: busy }, o.label);
        b.addEventListener('click', () => sendCmd({ action: 'mic', deviceId: o.id || null }));
        return b;
      }))),
    el('p', { class: 'ctl-hint', text: phone && !phone.audio ? '⚠ Telefon nie ma teraz działającego mikrofonu.' : busy ? 'Mikrofonu nie zmienisz w trakcie nagrywania.' : 'Wybrany mikrofon telefon zapamiętuje.' }),
  ];
}

// wartości z telefonu do suwaków/przycisków (bez ruszania suwaka, który użytkownik właśnie przesuwa)
function updateDetailValues() {
  const active = document.activeElement;
  for (const node of $('#detailBody').querySelectorAll('[data-key]')) {
    const k = node.dataset.key;
    const v = liveValue(k);
    if (v === undefined) continue;
    if (node.tagName === 'INPUT') {
      if (node === active || node.dataset.dragging) continue;
      node.value = v;
      const o = node.parentElement.querySelector('output');
      if (o) o.textContent = fmtVal(k, v);
    } else {
      for (const b of node.children) b.classList.toggle('on', b.dataset.value === JSON.stringify(node.dataset.kind === 'bool' ? !!v : v));
    }
  }
}

export function initTiles() {
  $('#detailBack').addEventListener('click', showTiles);
}
