<script setup lang="ts">
import type { ArenaId } from '../../../match/index.js';
import { ARENAS, ARENA_LEVELS, ARENA_NAMES } from '../../domain/progression/profile.js';
import { usePreferencesStore } from '../../stores/preferences.js';
const preferences = usePreferencesStore();
const arena = defineModel<ArenaId>({ required: true });
</script>

<template>
  <label>
    Арена
    <select id="arena-select" v-model="arena">
      <option
        v-for="id in ARENAS"
        :key="id"
        :value="id"
        :disabled="!preferences.canSelectArena(id)"
      >
        {{ ARENA_NAMES[id] }}
        {{ preferences.canSelectArena(id) ? '' : ' / уровень ' + ARENA_LEVELS[id] }}
      </option>
    </select>
  </label>
</template>
