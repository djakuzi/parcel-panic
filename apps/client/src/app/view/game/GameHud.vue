<script setup lang="ts">
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
</script>

<template>
  <section id="hud" class="hud" :hidden="!ui.hudVisible">
    <div class="metrics">
      <div class="metric">
        <small>ЗАКАЗЫ</small><strong id="quota">{{ ui.hud.quota }}</strong>
        <div class="meter"><i id="quota-bar" :style="{ width: ui.hud.quotaWidth }"></i></div>
      </div>
      <div class="metric timer">
        <small>ДО ЗАКРЫТИЯ</small><strong id="time">{{ ui.hud.time }}</strong>
      </div>
      <div class="metric">
        <small>ОЧКИ · {{ ui.hud.combo }}</small
        ><strong id="score">{{ ui.hud.score }}</strong>
      </div>
      <div class="metric">
        <small>СКЛАД</small><strong id="integrity">{{ ui.hud.integrity }}</strong>
        <div class="meter">
          <i id="integrity-bar" :style="{ width: ui.hud.integrityWidth }"></i>
        </div>
      </div>
    </div>
    <div class="terminal-key">
      <span class="sol">■ A</span><span class="ion">■ B</span><span class="void">■ C</span>
      <span>◆ Сканер</span><span>❄ Охладитель</span><span>▣ Упаковщик</span>
    </div>
    <div class="order-board">
      <b id="arena-name">{{ ui.hud.arena }}</b>
      <span id="contracts">{{ ui.hud.contracts }}</span>
      <span id="urgent-order">{{ ui.hud.urgent }}</span>
    </div>
    <div id="notice" class="notice" :key="ui.hud.notice">{{ ui.hud.notice }}</div>
    <div v-if="ui.hud.guide" id="first-order-guide" class="first-order-guide">
      <b>ПЕРВЫЙ ЗАКАЗ</b> {{ ui.hud.guide }}
    </div>
    <div class="bottom">
      <div class="energy" :class="{ guest: ui.role === 'guest' }">
        <small
          >РОБОТ <span id="player-id">{{ ui.hud.playerId }}</span></small
        >
        <div class="meter"><i id="energy-bar" :style="{ width: ui.hud.energyWidth }"></i></div>
        <span id="held">{{ ui.hud.held }}</span>
        <span v-if="ui.hud.partner">Напарник · {{ ui.hud.partner }}</span>
      </div>
      <div class="event" id="event">
        {{ ui.hud.event }} · {{ ui.hud.task }}
        <div id="gate-status" class="gate-status">{{ ui.hud.gate }}</div>
        <div v-if="ui.hud.fault" id="station-fault" class="gate-status">{{ ui.hud.fault }}</div>
      </div>
      <div class="shortcuts">
        <kbd>WASD</kbd> движение <kbd>E</kbd> взять / отпустить <kbd>Q</kbd> бросок / охлаждение
        <kbd>SPACE</kbd> рывок <kbd>ESC</kbd> пауза
      </div>
    </div>
  </section>
</template>
