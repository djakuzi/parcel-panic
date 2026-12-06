import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { ArenaId, MatchResult } from '../../match/index.js';
import { store, stored } from '../../core/index.js';
import { normalizeSettings, type Settings } from '../domain/settings/preferences.js';
import {
  achievements,
  canSelectArena as unlocked,
  levelOf,
  normalizeProfile,
  recordShift,
  type Reward,
} from '../domain/progression/profile.js';

export const usePreferencesStore = defineStore('preferences', () => {
  const settings = ref(normalizeSettings(stored<unknown>('pp-settings', null)));
  const persistedBest = stored('pp-best', 0);
  const profile = shallowRef(normalizeProfile(stored<unknown>('pp-profile-v1', null)));
  const best = ref(
    Math.max(
      Number.isFinite(persistedBest) ? persistedBest : 0,
      ...Object.values(profile.value.records).map((r) => r.score),
    ),
  );
  const level = computed(() => levelOf(profile.value.xp));
  const badges = computed(() => achievements(profile.value));
  const lastReward = shallowRef<Reward | null>(null);

  function saveSettings(next: Settings) {
    settings.value = normalizeSettings(next);
    store('pp-settings', settings.value);
  }

  function canSelectArena(id: ArenaId) {
    return unlocked(profile.value, id);
  }

  function recordResult(result: MatchResult) {
    const next = recordShift(profile.value, result);
    profile.value = next.profile;
    lastReward.value = next.reward;
    best.value = Math.max(best.value, profile.value.records[result.arenaId].score);
    store('pp-best', best.value);
    store('pp-profile-v1', profile.value);
  }

  return {
    settings,
    best,
    profile,
    level,
    badges,
    lastReward,
    saveSettings,
    canSelectArena,
    recordResult,
  };
});
