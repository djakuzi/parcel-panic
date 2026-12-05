<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Sunny Warehouse · руководство</p>
    <h2>Работаем в команде!</h2>
    <p>Цвет и знак на крышке указывают адрес. Доставьте груз в соответствующую зону и отпустите его.</p>
    <div class="legend">
      <div><b>WASD / стрелки</b> — движение относительно экрана.</div>
      <div><b>E</b> — взять, поймать или отпустить ближайший груз.</div>
      <div><b>SPACE</b> — рывок без груза; бросок в направлении движения с лёгким грузом.</div>
      <div><b>Q</b> — охлаждение и торможение; сканирование запечатанных грузов на фиолетовой площадке в центре.</div>
      <div><b>Запечатанный</b> — фиолетовый модуль. На сканере нажмите Q; зелёный индикатор означает готовность.</div>
      <div><b>Тяжёлый</b> — одному медленно, вдвоём быстрее. Не бросается.</div>
      <div><b>Пас</b> — бросьте лёгкий груз напарнику; поймайте E до окончания следа. Доставка даст +75 очков.</div>
      <div><b>Магнитный</b> притягивает соседние грузы; <b>летучий</b> нагревается; <b>скользкий</b> долго катится.</div>
      <div><b>Конвейер</b> сдвигает свободные грузы. Обходите перегородки, не допускайте переполнения.</div>
    </div>
    <div class="actions"><AppButton id="back" kind="primary" @click="actions.back">Назад</AppButton></div>
  </AppPanel>
</template>
