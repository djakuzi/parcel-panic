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
    <p class="eyebrow">{{ ui.role === 'host' ? 'HOST' : 'GUEST' }} / P2P</p>
    <h2>Собираем команду</h2>
    <div class="crew">
      <div class="crew-card"><div class="robot-face"><i></i><i></i></div><span>Робот 01 · хост</span><small>Готов к смене</small></div>
      <div class="crew-card guest"><div class="robot-face"><i></i><i></i></div><span>Робот 02 · напарник</span><small>{{ ui.connected ? 'Подключён' : 'Ждём подключения' }}</small></div>
    </div>
    <p class="hint">Sunny Warehouse · совместная переноска, сканирование и пасы</p>
    <div class="code">{{ ui.roomCode }}</div>
    <p id="room-info">{{ ui.roomInfo }}</p>
    <div id="err" class="err">{{ ui.error }}</div>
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
