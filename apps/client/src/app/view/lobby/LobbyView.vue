<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import ArenaSelect from '../../features/matchSetup/ArenaSelect.vue';
import DifficultySelect from '../../features/matchSetup/DifficultySelect.vue';
import { useSessionUiStore } from '../../stores/sessionUi.js';
const ui = useSessionUiStore();
const actions = useSessionActions();
</script>

<template>
  <AppPanel wide>
    <p class="eyebrow">{{ ui.role === 'host' ? 'HOST' : 'GUEST' }} / P2P</p>
    <h2>Соберите экипаж</h2>
    <div class="crew-slots">
      <div class="crew-slot">
        <span class="crew-avatar orange" aria-hidden="true">01</span>
        <strong>{{ ui.role === 'host' ? 'Вы · логист' : 'Логист' }}</strong>
        <small>Быстрая перевозка</small>
        <small>{{ ui.connected || ui.role === 'host' ? 'В комнате' : 'Подключение' }}</small>
      </div>
      <div class="crew-slot" :class="{ waiting: !ui.connected && ui.role === 'host' }">
        <span class="crew-avatar teal" aria-hidden="true">02</span>
        <strong>{{ ui.role === 'guest' ? 'Вы · инженер' : 'Инженер' }}</strong>
        <small>Питание, охлаждение и заряд</small>
        <small>{{ ui.connected || ui.role === 'guest' ? 'В комнате' : 'Ожидание' }}</small>
      </div>
    </div>
    <small class="field-caption">Код приглашения</small>
    <div class="code">{{ ui.roomCode }}</div>
    <p id="room-info">{{ ui.roomInfo }}</p>
    <div id="err" class="err">{{ ui.error }}</div>
    <ArenaSelect v-if="ui.role === 'host'" v-model="ui.arenaId" />
    <DifficultySelect v-if="ui.role === 'host'" v-model="ui.difficulty" duo />
    <p v-else class="hint">Хост выбирает сектор и запускает смену.</p>
    <div class="actions">
      <AppButton id="copy" tag="INVITE" @click="actions.copyInvite">Копировать ссылку</AppButton>
      <AppButton
        v-if="ui.role === 'host'"
        id="launch"
        tag="CO-OP"
        kind="primary"
        :disabled="!ui.connected"
        @click="actions.launch"
        >Начать смену</AppButton
      >
      <AppButton id="back" kind="secondary" @click="actions.home">Покинуть комнату</AppButton>
    </div>
  </AppPanel>
</template>
