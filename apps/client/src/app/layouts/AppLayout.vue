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
      <b>PP<span>!</span></b><small>SUNNY WAREHOUSE</small>
    </div>
    <div id="link-status" class="tag">{{ ui.linkStatus }}</div>
  </header>
  <main id="screen" class="screen" aria-live="polite"><RouterView /></main>
  <GameHud />
  <footer class="footer">
    <span>SUNNY WAREHOUSE / SHIFT 01</span><span>SOLO · CO-OP</span>
  </footer>
</template>
