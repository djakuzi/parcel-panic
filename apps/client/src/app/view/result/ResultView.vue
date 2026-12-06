<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { useSessionUiStore } from '../../stores/sessionUi.js';
import { usePreferencesStore } from '../../stores/preferences.js';
import { ARENA_NAMES } from '../../domain/progression/profile.js';
const ui = useSessionUiStore();
const preferences = usePreferencesStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel v-if="ui.result" wide>
    <p class="eyebrow">{{ ui.result.won ? 'SHIFT COMPLETE' : 'SHIFT FAILED' }}</p>
    <h2 class="result-title" :class="{ failed: !ui.result.won }">
      {{ ui.result.won ? 'Смена выполнена' : 'Станция не справилась' }}
    </h2>
    <p>{{ ARENA_NAMES[ui.result.arenaId] }} · {{ ui.result.mode === 'solo' ? 'Solo' : 'Duo' }}</p>
    <div class="shift-stars" :aria-label="`${ui.result.stars} из 3 звёзд`">
      <span v-for="n in 3" :key="n" :class="{ earned: n <= ui.result.stars }">★</span>
    </div>
    <div class="result-metrics">
      <div>
        <small>ДОСТАВЛЕНО</small>
        <strong>{{ ui.result.delivered }}/{{ ui.result.quota }}</strong>
      </div>
      <div>
        <small>ОЧКИ</small>
        <strong>{{ ui.result.score }}</strong>
      </div>
      <div>
        <small>ЦЕЛОСТНОСТЬ</small>
        <strong>{{ ui.result.integrity }}%</strong>
      </div>
    </div>
    <p class="hint">Личный рекорд: {{ preferences.best }} очков</p>
    <div class="result-contracts">
      <span
        >Срочные доставки <b>{{ ui.result.expressDelivered }}</b></span
      ><span
        >Командные доставки <b>{{ ui.result.teamDelivered }}</b></span
      ><span
        >Сложные грузы <b>{{ ui.result.complexDelivered }}</b></span
      >
    </div>
    <div v-if="preferences.lastReward" class="profile-rank">
      <strong id="shift-xp">+{{ preferences.lastReward.xp }} XP</strong>
      <span>Уровень {{ preferences.lastReward.level }}</span>
      <div class="meter">
        <i :style="{ width: (preferences.profile.xp % 100) + '%' }"></i>
      </div>
      <small v-if="preferences.lastReward.newRecord">Новый рекорд арены!</small>
      <small v-for="id in preferences.lastReward.unlocked" :key="id">
        Открыта арена: {{ ARENA_NAMES[id] }}
      </small>
      <small v-for="badge in preferences.lastReward.achievements" :key="badge">
        Достижение: {{ badge }}
      </small>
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
