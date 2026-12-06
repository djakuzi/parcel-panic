<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useSessionUiStore } from '../stores/sessionUi.js';
import GameHud from '../view/game/GameHud.vue';
const ui = useSessionUiStore();
</script>

<template>
  <canvas id="arena" aria-label="Трёхмерная игровая арена"></canvas>
  <div class="vignette" :class="{ 'menu-vignette': ui.view !== 'play' }"></div>
  <header class="mast">
    <div class="brand">
      <b>PARCEL<span> / </span>PANIC</b><small>SECTOR OPERATIONS</small>
    </div>
    <div id="link-status" class="tag">{{ ui.linkStatus }}</div>
  </header>
  <main id="screen" class="screen" aria-live="polite"><RouterView /></main>
  <GameHud />
  <footer class="footer"><span>WAREHOUSE EDITION</span><span>СОЛО · КООПЕРАТИВ</span></footer>
</template>
