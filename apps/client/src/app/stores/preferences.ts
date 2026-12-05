import { defineStore } from 'pinia';
import { ref } from 'vue';
import { store, stored } from '../../core/index.js';
import { normalizeSettings, type Settings } from '../domain/settings/preferences.js';

export const usePreferencesStore = defineStore('preferences', () => {
  const settings = ref(normalizeSettings(stored<unknown>('pp-settings', null)));
  const persistedBest = stored('pp-best', 0);
  const best = ref(Number.isFinite(persistedBest) ? persistedBest : 0);

  function saveSettings(next: Settings) {
    settings.value = normalizeSettings(next);
    store('pp-settings', settings.value);
  }

  function saveScore(score: number) {
    best.value = Math.max(best.value, score);
    store('pp-best', best.value);
  }

  return { settings, best, saveSettings, saveScore };
});
