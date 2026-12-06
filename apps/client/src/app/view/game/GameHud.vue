<script setup lang="ts">
import { computed } from 'vue';
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
const timeLow = computed(() => Number(ui.hud.time.split(':')[0]) === 0);
const integrityLow = computed(() => parseFloat(ui.hud.integrity) <= 35);
</script>

<template>
  <section id="hud" class="hud" :hidden="!ui.hudVisible">
    <div class="metrics">
      <div class="metric">
        <small>ЗАКАЗЫ</small>
        <strong id="quota">{{ ui.hud.quota }}</strong>
        <div class="meter"><i id="quota-bar" :style="{ width: ui.hud.quotaWidth }"></i></div>
      </div>
      <div class="metric timer" :class="{ critical: timeLow }">
        <small>ДО ЗАКРЫТИЯ</small>
        <strong id="time">{{ ui.hud.time }}</strong>
      </div>
      <div class="metric">
        <small>ОЧКИ · {{ ui.hud.combo }}</small>
        <strong id="score">{{ ui.hud.score }}</strong>
      </div>
      <div class="metric" :class="{ critical: integrityLow }">
        <small>СКЛАД</small>
        <strong id="integrity">{{ ui.hud.integrity }}</strong>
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
      <span v-if="ui.hud.chain" id="production-chain">{{ ui.hud.chain }}</span>
      <span v-if="ui.hud.dispatch" id="dispatch-window">{{ ui.hud.dispatch }}</span>
    </div>
    <div id="notice" class="notice" :key="ui.hud.notice" role="status">{{ ui.hud.notice }}</div>
    <div v-if="ui.hud.guide" id="first-order-guide" class="first-order-guide">
      <b>ПЕРВЫЙ ЗАКАЗ</b> {{ ui.hud.guide }}
    </div>
    <div class="bottom">
      <div
        class="energy"
        :class="{ guest: ui.role === 'guest', depleted: parseFloat(ui.hud.energyWidth) < 20 }"
      >
        <small>РОБОТ</small>
        <span id="player-id">{{ ui.hud.playerId }}</span>
        <strong>{{ Math.round(parseFloat(ui.hud.energyWidth)) }}%</strong>
        <div class="meter"><i id="energy-bar" :style="{ width: ui.hud.energyWidth }"></i></div>
        <span v-if="ui.hud.operator" id="operator-role">{{ ui.hud.operator }}</span>
        <span id="held">{{ ui.hud.held }}</span>
        <div v-if="ui.hud.cargoProgress" class="cargo-progress">
          <small>ОБРАБОТКА · {{ ui.hud.cargoProgress }}</small>
          <div class="meter">
            <i id="cargo-progress-bar" :style="{ width: ui.hud.cargoProgress }"></i>
          </div>
        </div>
        <span v-if="ui.hud.partner">Напарник · {{ ui.hud.partner }}</span>
      </div>
      <div class="event" id="event">
        <small>СОСТОЯНИЕ СЕКТОРА</small>
        <strong>{{ ui.hud.event }}</strong>
        <div>{{ ui.hud.task }}</div>
        <div v-if="ui.hud.operation" id="team-operation">{{ ui.hud.operation }}</div>
        <div v-if="ui.hud.equipment" id="equipment-status">{{ ui.hud.equipment }}</div>
        <div id="gate-status" class="gate-status">{{ ui.hud.gate }}</div>
        <div v-if="ui.hud.fault" id="station-fault" class="gate-status">{{ ui.hud.fault }}</div>
      </div>
      <div class="shortcuts">
        <span><kbd>WASD</kbd> движение</span>
        <span><kbd>E</kbd> захват</span>
        <span><kbd>Q</kbd> бросок / охлаждение</span>
        <span><kbd>SPACE</kbd> рывок</span>
        <span><kbd>ESC</kbd> пауза</span>
      </div>
    </div>
  </section>
</template>
