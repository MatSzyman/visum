// Górny pasek: latarka, „HD · 30” i jego szuflada (rozdzielczość, klatki, jakość).
import { $, el } from '../shared/dom.js';
import { RES, FPS, BITRATES, NA_SAFARI } from './constants.js';
import { S, liveValue, isBusy } from './state.js';
import { sendCmd, sendLive } from './commands.js';
import { toggleSheet } from './sheets.js';

export function renderTop() {
  const caps = S.phone?.caps || {};
  const torchOn = !!liveValue('torch');
  const tb = $('#torchBtn');
  tb.disabled = !('torch' in caps);
  tb.title = 'torch' in caps ? (torchOn ? 'Latarka: włączona' : 'Latarka: wyłączona') : `Latarka — ${NA_SAFARI}`;
  tb.classList.toggle('on', torchOn);
  tb.querySelector('use').setAttribute('href', torchOn ? '#i-bolt' : '#i-bolt-off');

  const w = S.phone?.want;
  const r = w && RES.find((x) => x.w === w.width && x.h === w.height);
  $('#fmtRes').textContent = r ? r.short : w ? `${w.height}p` : 'HD';
  $('#fmtFps').textContent = w ? String(w.fps) : '30';
  $('#fmtBtn').classList.toggle('open', S.sheet === 'fmt');
}

export function renderFmtSheet() {
  if (S.sheet !== 'fmt' || !S.phone) return;
  const caps = S.phone.caps || {};
  const want = S.phone.want || {};
  const busy = isBusy();
  const longMax = Math.max(caps.width?.max || 0, caps.height?.max || 0) || Infinity;
  const shortMax = Math.min(caps.width?.max || Infinity, caps.height?.max || Infinity);
  const fpsMax = caps.frameRate?.max || 60;

  const row = (k, opts) => el('div', { class: 'fmt-row' }, el('div', { class: 'k', text: k }), el('div', { class: 'v' }, opts));
  const opt = (text, on, disabled, act, title) => {
    const b = el('button', { class: on ? 'on' : '', disabled: !!disabled, title: title || null }, text);
    if (act) b.addEventListener('click', act);
    return b;
  };
  $('#fmtRows').replaceChildren(
    row('ROZDZIELCZOŚĆ', RES.filter((r) => r.w <= longMax && r.h <= shortMax).map((r) =>
      opt(r.short, r.w === want.width && r.h === want.height, busy, () => sendCmd({ action: 'camera', width: r.w, height: r.h })))),
    row('KLATKI / S', [
      ...FPS.map((f) => opt(String(f), f === want.fps, busy || f > fpsMax + 0.5, () => sendCmd({ action: 'camera', fps: f }),
        f > fpsMax + 0.5 ? `Kamera obsługuje maks. ${Math.round(fpsMax)} kl/s` : null)),
      opt('120', false, true, null, 'Slow-mo jest na razie wyłączone'),
    ]),
    row('JAKOŚĆ  MB/S', BITRATES.map((b) =>
      opt(String(b / 1e6), b === want.bitrate, busy, () => sendCmd({ action: 'bitrate', value: b })))),
  );
}

export function initTopBar() {
  $('#torchBtn').addEventListener('click', () => sendLive('torch', !liveValue('torch')));
  $('#fmtBtn').addEventListener('click', () => toggleSheet('fmt'));
  $('#moreBtn').addEventListener('click', () => toggleSheet('ctl'));
  $('#thumbBtn').addEventListener('click', () => toggleSheet('takes'));
  $('#island').addEventListener('click', () => toggleSheet('log'));
}
