<script setup lang="ts">
import type { ArenaId } from '../../../match/index.js';
import { ARENAS, ARENA_LEVELS, ARENA_NAMES } from '../../domain/progression/profile.js';
import { usePreferencesStore } from '../../stores/preferences.js';
const preferences = usePreferencesStore();
const arena = defineModel<ArenaId>({ required: true });
const description: Record<ArenaId, string> = {
  sector07: 'Ворота и командные передачи',
  factory: 'Конвейеры и подвижная платформа',
  reactor: 'Гравитация и аварии станций',
};
</script>

<template>
  <section class="arena-picker" aria-label="Выбор арены">
    <h3>Выберите сектор</h3>
    <div class="arena-cards">
      <button
        v-for="id in ARENAS"
        :key="id"
        type="button"
        class="arena-card"
        :class="id"
        :aria-pressed="arena === id"
        :disabled="!preferences.canSelectArena(id)"
        @click="arena = id"
      >
        <span class="arena-preview" aria-hidden="true">
          <i></i><i></i><i></i><b></b>
        </span>
        <span class="arena-copy">
          <strong>{{ ARENA_NAMES[id] }}</strong>
          <small>{{ description[id] }}</small>
          <small v-if="!preferences.canSelectArena(id)">
            Закрыто · уровень {{ ARENA_LEVELS[id] }}
          </small>
          <small v-else-if="arena === id">Выбрано</small>
          <small v-else>Доступно</small>
        </span>
      </button>
    </div>
    <label class="quick-select">
      Быстрый выбор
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
  </section>
</template>
