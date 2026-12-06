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
    <p class="eyebrow">SECTOR OPERATIONS · Карьера</p>
    <div class="crew-label">
      <span class="crew-dot orange"></span><span class="crew-dot teal"></span> Экипаж готов к смене
    </div>
    <h1>Parcel<br /><em>Panic!</em></h1>
    <p>
      Три арены. Два робота. Сто двадцать секунд хаоса. Бросайте, ловите, охлаждайте и открывайте
      проход напарнику.
    </p>
    <div class="actions">
      <AppButton id="multi" tag="2 игрока" kind="primary" @click="actions.multiMenu"
        >Играть вдвоём</AppButton
      >
      <AppButton id="solo" tag="1 игрок" @click="actions.soloMenu">Одиночная смена</AppButton>
      <AppButton id="profile" :tag="'LVL ' + preferences.level" @click="actions.showProfile">
        Профиль оператора
      </AppButton>
      <AppButton id="help" tag="Как играть" @click="actions.showHelp">Инструктаж</AppButton>
      <AppButton id="settings" tag="Опции" kind="secondary" @click="actions.showSettings"
        >Настройки</AppButton
      >
    </div>
    <p class="hint">
      Уровень {{ preferences.level }} · {{ preferences.profile.xp }} XP · рекорд
      {{ preferences.best }} очков
    </p>
  </AppPanel>
</template>
