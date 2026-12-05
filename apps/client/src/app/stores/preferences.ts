import { store, stored } from '../../core/platform/tool/storage/index.js';

export type Settings = { quality: number; sound: boolean };

export function createPreferences() {
  let settings = stored<Settings>('pp-settings', { quality: 1.5, sound: true });
  if (![1, 1.5, 2].includes(settings.quality)) settings.quality = 1.5;
  let best = stored('pp-best', 0);
  if (!Number.isFinite(best)) best = 0;
  return {
    get settings() {
      return settings;
    },
    get best() {
      return best;
    },
    saveSettings(next: Settings) {
      settings = next;
      store('pp-settings', settings);
    },
    saveScore(score: number) {
      best = Math.max(best, score);
      store('pp-best', best);
    },
  };
}
