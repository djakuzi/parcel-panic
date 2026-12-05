<script setup lang="ts">
import AppPanel from '../shared/components/AppPanel.vue';
import { useSessionUiStore } from '../stores/sessionUi.js';
const ui = useSessionUiStore();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Hardware error</p>
    <h2>Не удалось запустить игру</h2>
    <p id="fatal">{{ ui.error }}</p>
  </AppPanel>
</template>
