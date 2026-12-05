import { defineStore } from 'pinia';
import { ref } from 'vue';
import { store } from '../../core/platform/tool/storage/index.js';
import {
  loadBest,
  loadSettings,
  normalizeSettings,
  type Settings,
} from '../domain/settings/preferences.js';

export const usePreferencesStore = defineStore('preferences', () => {
  const settings = ref(loadSettings());
  const best = ref(loadBest());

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
