<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Field manual / 07</p>
    <h2>Инструктаж оператора</h2>
    <p>
      Цвет корпуса определяет терминал. Подойдите к грузу, нажмите E, тащите его в цветовую зону и
      нажмите E снова. Отпущенный груз должен остановиться внутри терминала.
    </p>
    <div class="legend">
      <div><b>WASD / стрелки</b> — движение относительно экрана</div>
      <div><b>E</b> — захват ближайшего груза / отпускание</div>
      <div><b>SPACE</b> — рывок, расход 24 энергии</div>
      <div><b>Q</b> — импульс: охлаждает и тормозит грузы рядом</div>
      <div><b>Обычный</b> — базовый контейнер</div>
      <div>
        <b>Тяжёлый</b> — тёмные скобы, медленный, бонус +50; два оператора могут тянуть вместе
      </div>
      <div><b>Магнитный</b> — сине-красный магнит притягивает соседние грузы</div>
      <div><b>Летучий</b> — красная лампа, перегрев при захвате; охлаждайте Q</div>
      <div><b>Скользкий</b> — белая полоса, долго движется по инерции</div>
      <div>
        <b>Ошибки</b> — неверный адрес, разрыв и переполнение повреждают станцию. Серии доставок
        повышают очки.
      </div>
    </div>
    <div class="actions">
      <AppButton id="back" kind="primary" @click="actions.back">Назад</AppButton>
    </div>
  </AppPanel>
</template>
