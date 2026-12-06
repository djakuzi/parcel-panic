<script setup lang="ts">
import type { Difficulty } from '../../../match/index.js';
defineProps<{ duo?: boolean }>();
const difficulty = defineModel<Difficulty>({ required: true });
</script>

<template>
  <label>
    Уровень сложности
    <select id="difficulty" v-model="difficulty">
      <option value="rookie">Стажёр / {{ duo ? 10 : 6 }} грузов</option>
      <option value="normal">Оператор / {{ duo ? 13 : 9 }} грузов</option>
      <option value="chaos">Катастрофа / {{ duo ? 16 : 12 }} грузов</option>
    </select>
  </label>
</template>
