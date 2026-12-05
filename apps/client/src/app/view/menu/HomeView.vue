<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { usePreferencesStore } from '../../stores/preferences.js';
const preferences = usePreferencesStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel home>
    <p class="eyebrow">Служба аномальной логистики / 07</p>
    <h1>Parcel<br /><em>Panic</em></h1>
    <p>Неправильные посылки. Правильные адреса. Две минуты до закрытия смены.</p>
    <div class="actions">
      <AppButton id="solo" tag="01 / SOLO" kind="primary" @click="actions.soloMenu"
        >Одиночная смена</AppButton
      >
      <AppButton id="multi" tag="02 / P2P" @click="actions.multiMenu">Кооператив</AppButton>
      <AppButton id="help" tag="03 / MANUAL" @click="actions.showHelp">Инструктаж</AppButton>
      <AppButton id="settings" tag="04 / CONFIG" kind="secondary" @click="actions.showSettings"
        >Настройки</AppButton
      >
    </div>
    <p class="hint">Личный рекорд: {{ preferences.best }} очков · управление с клавиатуры</p>
  </AppPanel>
</template>
