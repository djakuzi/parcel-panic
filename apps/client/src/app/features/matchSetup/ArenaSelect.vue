<script setup lang="ts">
import type { ArenaId } from '../../../match/index.js';
const arena = defineModel<ArenaId>({ required: true });
</script>

<template>
  <label>
    Арена
    <select id="arena-select" v-model="arena">
      <option value="sector07">Sunny Warehouse / склад</option>
      <option value="factory">Conveyor Factory / конвейеры</option>
      <option value="reactor">Reactor Complex / гравитация</option>
    </select>
  </label>
</template>
