<script setup lang="ts">
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
</script>

<template>
  <section id="hud" class="hud" :hidden="!ui.hudVisible">
    <div class="metrics">
      <div class="metric">
        <small>Доставки</small><strong id="quota">{{ ui.hud.quota }}</strong>
        <div class="meter"><i id="quota-bar" :style="{ width: ui.hud.quotaWidth }"></i></div>
      </div>
      <div class="metric timer">
        <small>Время</small><strong id="time">{{ ui.hud.time }}</strong>
      </div>
      <div class="metric">
        <small>Очки · {{ ui.hud.combo }}</small><strong id="score">{{ ui.hud.score }}</strong>
      </div>
      <div class="metric">
        <small>Склад</small><strong id="integrity">{{ ui.hud.integrity }}</strong>
        <div class="meter"><i id="integrity-bar" :style="{ width: ui.hud.integrityWidth }"></i></div>
      </div>
    </div>
    <div class="terminal-key">
      <span class="sol">● A · SOL</span><span class="ion">◆ B · ION</span>
      <span class="void">▲ C · VOID</span>
    </div>
    <div id="notice" class="notice">{{ ui.hud.notice }}</div>
    <div class="bottom">
      <div class="energy">
        <small>Робот <span id="player-id">{{ ui.hud.playerId }}</span></small>
        <div class="meter"><i id="energy-bar" :style="{ width: ui.hud.energyWidth }"></i></div>
        <span id="held">{{ ui.hud.held }}</span>
      </div>
      <div class="event" id="event">
        <strong>{{ ui.hud.task }}</strong><span>{{ ui.hud.team }}</span><span>{{ ui.hud.event }}</span>
      </div>
      <div class="shortcuts">
        <kbd>WASD</kbd> движение <kbd>E</kbd> взять / поймать / отпустить
        <kbd>SPACE</kbd> рывок / пас <kbd>Q</kbd> сканер / охлаждение <kbd>ESC</kbd> пауза
      </div>
    </div>
  </section>
</template>
