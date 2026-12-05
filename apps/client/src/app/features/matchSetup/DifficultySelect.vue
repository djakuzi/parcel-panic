<script setup lang="ts">
import type { Difficulty } from '../../../config/configs/game.js';
const difficulty = defineModel<Difficulty>({ required: true });
</script>

<template>
  <label>
    Уровень сложности
    <select id="difficulty" v-model="difficulty">
      <option value="rookie">Стажёр / 6 грузов</option>
      <option value="normal">Оператор / 9 грузов</option>
      <option value="chaos">Катастрофа / 12 грузов</option>
    </select>
  </label>
</template>
