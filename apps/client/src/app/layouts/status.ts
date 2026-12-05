import { $ } from '../../core/dom/index.js';

export function setLinkStatus(message: string) {
  $('link-status').textContent = message;
}
