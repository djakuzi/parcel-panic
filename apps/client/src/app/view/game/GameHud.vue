<script setup lang="ts">
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
</script>

<template>
  <section id="hud" class="hud" :hidden="!ui.hudVisible">
    <div class="metrics">
      <div class="metric">
        <small>КВОТА / QUOTA</small><strong id="quota">{{ ui.hud.quota }}</strong>
        <div class="meter"><i id="quota-bar" :style="{ width: ui.hud.quotaWidth }"></i></div>
      </div>
      <div class="metric">
        <small>ЦЕЛОСТНОСТЬ</small><strong id="integrity">{{ ui.hud.integrity }}</strong>
        <div class="meter">
          <i id="integrity-bar" :style="{ width: ui.hud.integrityWidth }"></i>
        </div>
      </div>
      <div class="metric timer">
        <small>ДО КОНЦА СМЕНЫ</small><strong id="time">{{ ui.hud.time }}</strong>
      </div>
      <div class="metric">
        <small>ОЧКИ / SCORE</small><strong id="score">{{ ui.hud.score }}</strong>
      </div>
    </div>
    <div class="terminal-key">
      <span class="sol">■ SOL / A</span><span class="ion">■ ION / B</span
      ><span class="void">■ VOID / C</span>
    </div>
    <div id="notice" class="notice">{{ ui.hud.notice }}</div>
    <div class="bottom">
      <div class="energy">
        <small
          >ЗАРЯД ОПЕРАТОРА <span id="player-id">{{ ui.hud.playerId }}</span></small
        >
        <div class="meter"><i id="energy-bar" :style="{ width: ui.hud.energyWidth }"></i></div>
        <span id="held">{{ ui.hud.held }}</span>
      </div>
      <div class="event" id="event">{{ ui.hud.event }}</div>
      <div class="shortcuts">
        <kbd>WASD</kbd> ходьба <kbd>E</kbd> захват / отпускание <kbd>SPACE</kbd> рывок
        <kbd>Q</kbd> стабилизация <kbd>ESC</kbd> меню
      </div>
    </div>
  </section>
</template>
