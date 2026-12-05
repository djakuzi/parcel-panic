<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { useSessionUiStore } from '../../stores/sessionUi.js';
import { usePreferencesStore } from '../../stores/preferences.js';
const ui = useSessionUiStore();
const preferences = usePreferencesStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel v-if="ui.result">
    <p class="eyebrow">{{ ui.result.won ? 'SHIFT COMPLETE' : 'SHIFT FAILED' }}</p>
    <h2>{{ ui.result.won ? 'Смена выполнена' : 'Станция не справилась' }}</h2>
    <div class="shift-stars" :aria-label="`${ui.result.stars} из 3 звёзд`">
      <span v-for="n in 3" :key="n" :class="{ earned: n <= ui.result.stars }">★</span>
    </div>
    <div class="statline">
      <span>{{ ui.result.delivered }}/{{ ui.result.quota }} грузов</span>
      <span>{{ ui.result.score }} очков</span>
    </div>
    <p>Целостность станции: {{ ui.result.integrity }}%. Личный рекорд: {{ preferences.best }}.</p>
    <div class="result-contracts">
      <span
        >Срочные доставки <b>{{ ui.result.expressDelivered }}</b></span
      ><span
        >Командные доставки <b>{{ ui.result.teamDelivered }}</b></span
      ><span
        >Сложные грузы <b>{{ ui.result.complexDelivered }}</b></span
      >
    </div>
    <p class="hint">
      1 звезда — квота; 2 — целостность ≥70%; 3 — две срочные и две
      {{ ui.role === 'solo' ? 'сложные' : 'командные' }} доставки при целостности ≥70%.
    </p>
    <div class="actions">
      <AppButton
        v-if="ui.role !== 'guest'"
        id="retry"
        tag="RETRY"
        kind="primary"
        @click="actions.retry"
        >{{ ui.role === 'solo' ? 'Новая смена' : 'Вернуться в лобби' }}</AppButton
      >
      <AppButton id="exit" kind="secondary" @click="actions.home">Главное меню</AppButton>
    </div>
  </AppPanel>
</template>
