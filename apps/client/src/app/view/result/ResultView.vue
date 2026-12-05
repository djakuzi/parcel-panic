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
    <div class="medal-stars" aria-label="Оценка смены">{{ ui.result.won ? (ui.result.integrity >= 80 ? '★★★' : '★★☆') : '☆☆☆' }}</div>
    <h2>{{ ui.result.won ? 'Заказы отправлены!' : 'Новая смена — новый шанс' }}</h2>
    <div class="statline">
      <span>{{ ui.result.delivered }}/{{ ui.result.quota }} грузов</span>
      <span>{{ ui.result.score }} очков</span>
    </div>
    <p>Целостность станции: {{ ui.result.integrity }}%. Личный рекорд: {{ preferences.best }}.</p>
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
