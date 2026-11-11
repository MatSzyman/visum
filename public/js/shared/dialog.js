// Własne okno potwierdzenia/komunikatu zamiast confirm()/alert().
// Systemowe okna w Safari na iOS wstrzymują podgląd z kamery; to okno jest zwykłym elementem strony.
import { el } from './dom.js';

// Zwraca Promise<boolean>: true = potwierdzono, false = anulowano.
export function dialog({ title = '', text = '', ok = 'OK', cancel = 'Anuluj', danger = false } = {}) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const okBtn = el('button', { class: danger ? 'danger' : 'primary' }, ok);
    const cancelBtn = cancel ? el('button', { class: 'ghost' }, cancel) : null;
    const box = el('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
      title ? el('h3', { text: title }) : null,
      text ? el('p', { text }) : null,
      el('div', { class: 'dialog-actions' }, cancelBtn, okBtn)
    );
    const overlay = el('div', { class: 'dialog-overlay' }, box);

    const close = (result) => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(!cancelBtn); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(document.activeElement !== cancelBtn); }
      else e.stopPropagation(); // np. spacja na pulpicie nie uruchomi nagrywania pod oknem
    };

    okBtn.addEventListener('click', () => close(true));
    cancelBtn?.addEventListener('click', () => close(false));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(!cancelBtn); });
    document.addEventListener('keydown', onKey, true);
    document.body.append(overlay);
    okBtn.focus();
  });
}

export const notify = (text, title = '') => dialog({ title, text, cancel: null });
