import { $ } from '../../../core/dom/index.js';

export const btn = (id: string, text: string, tag = '', kind = '') =>
  `<button class="btn ${kind}" id="${id}">${text}<span>${tag}</span></button>`;

export function createPanel(onClick: () => void) {
  const screen = $('screen');
  return {
    show(content: string, home = false) {
      screen.innerHTML = `<article class="panel${home ? ' home' : ''}">${content}</article>`;
    },
    clear() {
      screen.replaceChildren();
    },
    bind(id: string, fn: () => void) {
      $(id)?.addEventListener('click', () => {
        onClick();
        fn();
      });
    },
    error(message: string) {
      const err = $('err');
      if (err) err.textContent = message;
    },
  };
}
