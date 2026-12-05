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
    <p class="eyebrow">SUNNY WAREHOUSE · Смена 01</p>
    <div class="crew-label">
      <span class="crew-dot orange"></span><span class="crew-dot teal"></span> Экипаж готов к смене
    </div>
    <h1>Parcel<br /><em>Panic!</em></h1>
    <p>
      Один склад. Два робота. Сто двадцать секунд хаоса. Бросайте, ловите, охлаждайте и открывайте
      проход напарнику.
    </p>
    <div class="actions">
      <AppButton id="multi" tag="2 игрока" kind="primary" @click="actions.multiMenu"
        >Играть вдвоём</AppButton
      >
      <AppButton id="solo" tag="1 игрок" @click="actions.soloMenu">Одиночная смена</AppButton>
      <AppButton id="help" tag="Как играть" @click="actions.showHelp">Инструктаж</AppButton>
      <AppButton id="settings" tag="Опции" kind="secondary" @click="actions.showSettings"
        >Настройки</AppButton
      >
    </div>
    <p class="hint">Личный рекорд: {{ preferences.best }} очков · управление с клавиатуры</p>
  </AppPanel>
</template>
