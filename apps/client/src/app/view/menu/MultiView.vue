<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { ref } from 'vue';
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
const code = ref('');
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">WebRTC / P2P</p>
    <h2>Два оператора</h2>
    <p>
      Создайте закрытую комнату или введите код напарника. Не требуется игровой сервер; доступность
      зависит от сети.
    </p>
    <div class="actions">
      <AppButton id="create" tag="HOST" kind="primary" @click="actions.createRoom"
        >Создать комнату</AppButton
      >
    </div>
    <label>
      Код комнаты
      <input
        id="room-input"
        v-model="code"
        autocomplete="off"
        spellcheck="false"
        placeholder="24 символа"
        maxlength="24"
      />
    </label>
    <div id="err" class="err">{{ ui.error }}</div>
    <div class="actions">
      <AppButton id="join" tag="GUEST" @click="actions.joinRoom(code)">Подключиться</AppButton>
      <AppButton id="back" kind="secondary" @click="actions.home">Назад</AppButton>
    </div>
  </AppPanel>
</template>
