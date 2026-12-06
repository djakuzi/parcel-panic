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
  <AppPanel>
    <p class="eyebrow">{{ ui.role === 'host' ? 'HOST' : 'GUEST' }} / P2P</p>
    <h2>Шлюз связи</h2>
    <div class="code">{{ ui.roomCode }}</div>
    <p id="room-info">{{ ui.roomInfo }}</p>
    <div id="err" class="err">{{ ui.error }}</div>
    <ArenaSelect v-if="ui.role === 'host'" v-model="ui.arenaId" />
    <DifficultySelect v-if="ui.role === 'host'" v-model="ui.difficulty" />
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
