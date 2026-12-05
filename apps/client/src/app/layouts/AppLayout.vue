<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useSessionUiStore } from '../stores/sessionUi.js';
import GameHud from '../view/game/GameHud.vue';
const ui = useSessionUiStore();
</script>

<template>
  <canvas id="arena" aria-label="Трёхмерная игровая арена"></canvas>
  <div class="vignette"></div>
  <header class="mast">
    <div class="brand">
      <b>PP<span> / </span>07</b><small>ANOMALY LOGISTICS DIVISION</small>
    </div>
    <div id="link-status" class="tag">{{ ui.linkStatus }}</div>
  </header>
  <main id="screen" class="screen" aria-live="polite"><RouterView /></main>
  <GameHud />
  <footer class="footer">
    <span>SECTOR 07 / BUILD 0.1.0</span><span>DESKTOP OPERATORS ONLY</span>
  </footer>
</template>
