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
    <div class="menu-kicker">SUNNY WAREHOUSE · СМЕНА 01</div>
    <h1>Parcel<br /><em>Panic!</em></h1>
    <p>Два робота, один склад и слишком много странных посылок. Сканируйте, передавайте и доставляйте заказы до конца смены.</p>
    <div class="actions">
      <AppButton id="multi" tag="2 ИГРОКА" kind="primary" @click="actions.multiMenu">Играть вдвоём</AppButton>
      <AppButton id="solo" tag="1 ИГРОК" @click="actions.soloMenu">Одиночная игра</AppButton>
      <AppButton id="help" tag="КАК ИГРАТЬ" @click="actions.showHelp">Обучение</AppButton>
      <AppButton id="settings" kind="secondary" @click="actions.showSettings">Настройки</AppButton>
    </div>
    <p class="hint">Рекорд: {{ preferences.best }} очков · браузерная игра</p>
  </AppPanel>
</template>
