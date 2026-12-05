<script setup lang="ts">
import AppPanel from '../shared/components/AppPanel.vue';
import AppButton from '../shared/components/AppButton.vue';
import { useSessionActions } from '../providers/sessionActions.js';
import { useSessionUiStore } from '../stores/sessionUi.js';
const ui = useSessionUiStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Shift suspended</p>
    <h2>Пауза</h2>
    <p>
      {{
        ui.role === 'guest'
          ? 'Ваш оператор остановлен; смена хоста продолжается.'
          : 'Игровое время остановлено.'
      }}
    </p>
    <div class="actions">
      <AppButton id="resume" tag="ESC" kind="primary" @click="actions.resume">Продолжить</AppButton>
      <AppButton id="settings" @click="actions.showSettings">Настройки</AppButton>
      <AppButton id="help" @click="actions.showHelp">Инструктаж</AppButton>
      <AppButton id="exit" kind="secondary" @click="actions.home">Завершить смену</AppButton>
    </div>
  </AppPanel>
</template>
