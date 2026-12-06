<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
import { ref } from 'vue';
import { usePreferencesStore } from '../../stores/preferences.js';
const preferences = usePreferencesStore();
const quality = ref(preferences.settings.quality);
const sound = ref(preferences.settings.sound);
const adaptive = ref(preferences.settings.adaptive);
function save() {
  preferences.saveSettings({
    quality: quality.value,
    sound: sound.value,
    adaptive: adaptive.value,
  });
}
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Operator configuration</p>
    <h2>Настройки</h2>
    <label>
      Масштаб рендеринга
      <select id="quality" v-model.number="quality" @change="save">
        <option value="1">Экономичный</option>
        <option value="1.5">Сбалансированный</option>
        <option value="2">Высокий</option>
      </select>
    </label>
    <label>
      Адаптивное разрешение (при низком FPS)
      <input id="adaptive" v-model="adaptive" type="checkbox" @change="save" />
    </label>
    <p class="hint">Снижает разрешение 3D-сцены, не меняя HUD, физику или скорость игры.</p>
    <label>
      Звуки интерфейса и событий
      <input id="sound" v-model="sound" type="checkbox" @change="save" />
    </label>
    <p>
      Управление: WASD / стрелки, E, Q, SPACE, ESC. Переназначение клавиш пока не поддерживается.
    </p>
    <div class="actions">
      <AppButton
        id="back"
        kind="primary"
        @click="
          save();
          actions.back();
        "
        >Сохранить и вернуться</AppButton
      >
    </div>
  </AppPanel>
</template>
