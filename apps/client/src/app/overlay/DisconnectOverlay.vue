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
    <p class="eyebrow">Connection interrupted</p>
    <h2>Связь потеряна</h2>
    <p>Смена приостановлена. Ожидаем того же напарника до 30 секунд. Не перезагружайте страницу.</p>
    <div id="err" class="err">{{ ui.error }}</div>
    <div class="actions">
      <AppButton id="exit" kind="secondary" @click="actions.home">Вернуться в меню</AppButton>
    </div>
  </AppPanel>
</template>
