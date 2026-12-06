import { createApp } from 'vue';
import { createPinia } from 'pinia';
import AppLayout from '../layouts/AppLayout.vue';
import { createAppRouter } from '../router/index.js';
import { usePreferencesStore } from '../stores/preferences.js';
import { useSessionUiStore } from '../stores/sessionUi.js';
import { createSessionController } from '../providers/sessionController.js';
import { sessionActionsKey } from '../providers/sessionActions.js';
import '../shared/styles/index.css';
import '../shared/styles/arcade.css';

export async function bootstrap(): Promise<void> {
  const app = createApp(AppLayout);
  const pinia = createPinia();
  const router = createAppRouter();
  app.use(pinia);
  app.use(router);
  const ui = useSessionUiStore(pinia);
  const preferences = usePreferencesStore(pinia);
  const session = createSessionController(ui, preferences, (name) => {
    void router.replace({ name });
  });
  app.provide(sessionActionsKey, session.actions);
  await router.isReady();
  app.mount('#app');
  try {
    const canvas = document.querySelector<HTMLCanvasElement>('#arena');
    if (!canvas) throw Error('Canvas is missing.');
    session.start(canvas);
    window.addEventListener('pagehide', session.dispose, { once: true });
  } catch (error) {
    session.dispose();
    ui.view = 'fatal';
    ui.error = error instanceof Error ? error.message : String(error);
    await router.replace({ name: 'fatal' });
  }
}
