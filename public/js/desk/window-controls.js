// Przyciski okna w aplikacji desktopowej (Electron): minimalizuj, rozmiar (w procentach), zamknij.
// W przeglądarce window.kameraDesktop nie istnieje, przyciski są wtedy ukryte (html:not(.in-app)).
import { $ } from '../shared/dom.js';
import { APP_W } from './viewfinder.js';

const STEP = 5;               // krok zmiany rozmiaru w procentach
const MIN = 50, MAX = 150;    // zakres; okno i tak nie wyjdzie poza ekran (pilnuje tego aplikacja)

// aktualny rozmiar = szerokość okna względem układu 100% (APP_W punktów)
const currentPercent = () => Math.round(innerWidth / APP_W * 100);

export function initWindowControls() {
  const app = window.kameraDesktop;
  if (!app) return;
  const wire = (id, action) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); action(); });
  wire('#winMin', () => app.minimize());
  wire('#winClose', () => app.close());

  const pop = $('#scalePop');
  const toast = $('#scaleToast');
  let toastTimer = null, closeTimer = null;

  const render = () => {
    const pct = currentPercent();
    $('#scaleValue').textContent = `${pct}%`;
    $('#scaleDown').disabled = pct <= MIN;
    $('#scaleUp').disabled = pct >= MAX;
  };
  const resize = (percent, announce) => {
    const target = Math.max(MIN, Math.min(MAX, percent));
    app.setScale(target);
    if (!announce) return;
    toast.textContent = `${target}%`;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 900);
  };
  const step = (dir, announce) => resize(currentPercent() + dir * STEP, announce);

  const setOpen = (open) => {
    pop.classList.toggle('open', open);
    $('#winSize').classList.toggle('open', open);
    clearTimeout(closeTimer);
    if (open) render();
  };
  $('#winSize').addEventListener('click', (e) => { e.currentTarget.blur(); setOpen(!pop.classList.contains('open')); });
  $('#scaleDown').addEventListener('click', () => step(-1, false));
  $('#scaleUp').addEventListener('click', () => step(1, false));
  $('#scaleValue').addEventListener('click', () => resize(app.defaultScale || 80, false));
  // pigułka znika sama, gdy kursor ją opuści
  pop.addEventListener('pointerleave', () => { closeTimer = setTimeout(() => setOpen(false), 700); });
  pop.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#scalePop, #winSize')) setOpen(false); });
  pop.addEventListener('click', (e) => e.target.closest('button')?.blur());

  addEventListener('resize', render);

  // Ctrl + kółko myszy, Ctrl + / Ctrl − / Ctrl 0
  let wheelAt = 0;
  addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (Date.now() - wheelAt < 80) return; // jedna zmiana na „ząbek”, nie lawina
    wheelAt = Date.now();
    step(e.deltaY < 0 ? 1 : -1, true);
  }, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (!e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); step(1, true); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); step(-1, true); }
    else if (e.key === '0') { e.preventDefault(); resize(app.defaultScale || 80, true); }
  });
  render();
}
