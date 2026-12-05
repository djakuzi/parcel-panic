import { $ } from '../../core/dom/index.js';
import { createSessionController } from '../features/session/controller.js';
import { createPanel } from '../shared/components/panel.js';
import { fatalScreen } from '../overlay/screens.js';

export function bootstrap(): void {
  const session = createSessionController($<HTMLCanvasElement>('arena'));
  try {
    session.start();
    window.addEventListener('pagehide', session.dispose, { once: true });
  } catch (error) {
    session.dispose();
    createPanel(() => {}).show(fatalScreen());
    $('fatal').textContent = error instanceof Error ? error.message : String(error);
  }
}
