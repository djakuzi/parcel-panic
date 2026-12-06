<script setup lang="ts">
import { storeToRefs } from 'pinia';
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { usePreferencesStore } from '../../stores/preferences.js';
import { ARENAS, ARENA_LEVELS, ARENA_NAMES } from '../../domain/progression/profile.js';

const preferences = usePreferencesStore();
const { profile, level, badges } = storeToRefs(preferences);
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">OPERATOR FILE / LOCAL</p>
    <h2>Профиль оператора</h2>
    <div class="profile-rank">
      <strong id="profile-level">Уровень {{ level }}</strong>
      <span>{{ profile.xp }} XP</span>
      <div class="meter">
        <i :style="{ width: (profile.xp % 100) + '%' }"></i>
      </div>
      <small>До следующего уровня: {{ 100 - (profile.xp % 100) }} XP</small>
    </div>
    <div class="profile-stats">
      <div><small>Смены</small><b>{{ profile.shifts }}</b></div>
      <div><small>Победы</small><b>{{ profile.wins }}</b></div>
      <div><small>Solo / Duo</small><b>{{ profile.solo }} / {{ profile.duo }}</b></div>
      <div><small>Грузы</small><b>{{ profile.delivered }}</b></div>
    </div>
    <h3>Медали и рекорды арен</h3>
    <div class="profile-arenas">
      <div v-for="id in ARENAS" :key="id" class="profile-arena">
        <div>
          <b>{{ ARENA_NAMES[id] }}</b>
          <small v-if="!preferences.canSelectArena(id)">
            Открывается на уровне {{ ARENA_LEVELS[id] }}
          </small>
          <small v-else>
            {{ profile.records[id].wins }} побед · {{ profile.records[id].shifts }} смен
          </small>
        </div>
        <div class="profile-record">
          <span :aria-label="profile.records[id].stars + ' из 3 звёзд'">
            <span
              v-for="n in 3"
              :key="n"
              :class="{ earned: n <= profile.records[id].stars }"
              >★</span
            >
          </span>
          <small>{{ profile.records[id].score }} очков</small>
        </div>
      </div>
    </div>
    <h3>Достижения</h3>
    <div class="profile-achievements">
      <div v-for="badge in badges" :key="badge.name" :class="{ earned: badge.earned }">
        <b>{{ badge.earned ? '✓ ' : '' }}{{ badge.name }}</b>
        <small>{{ badge.description }}</small>
      </div>
    </div>
    <p class="hint">
      Профиль хранится в этом браузере. В кооперативе награда общая для обоих операторов.
    </p>
    <div class="actions">
      <AppButton id="back" kind="secondary" @click="actions.home">Главное меню</AppButton>
    </div>
  </AppPanel>
</template>
