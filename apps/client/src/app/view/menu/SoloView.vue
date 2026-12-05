<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import DifficultySelect from '../../features/matchSetup/DifficultySelect.vue';
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Назначение смены</p>
    <h2>Один оператор</h2>
    <p>Сканируйте запечатанные грузы, охлаждайте опасные и отправляйте посылки. Все задачи доступны без напарника.</p>
    <DifficultySelect v-model="ui.difficulty" />
    <div class="actions">
      <AppButton id="start" tag="120 SEC" kind="primary" @click="actions.startSolo"
        >Начать смену</AppButton
      >
      <AppButton id="back" kind="secondary" @click="actions.home">Назад</AppButton>
    </div>
  </AppPanel>
</template>
