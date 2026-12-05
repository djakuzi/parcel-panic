<script setup lang="ts">
import AppPanel from '../../shared/components/AppPanel.vue';
import AppButton from '../../shared/components/AppButton.vue';
import { useSessionActions } from '../../providers/sessionActions.js';
const actions = useSessionActions();
</script>

<template>
  <AppPanel>
    <p class="eyebrow">Field manual / 07</p>
    <h2>Как спасти смену</h2>
    <p>
      Цвет корпуса определяет терминал. Подойдите к грузу, нажмите E, тащите его в цветовую зону и
      нажмите E снова. Отпущенный груз должен остановиться внутри терминала.
    </p>
    <div class="legend">
      <div><b>WASD / стрелки</b> — движение относительно экрана</div>
      <div><b>E</b> — захват ближайшего груза / отпускание</div>
      <div><b>SPACE</b> — рывок, расход 24 энергии</div>
      <div>
        <b>Q</b> — бросок лёгкого груза; без груза или с тяжёлым/летучим — охлаждающий импульс
      </div>
      <div><b>Обычный</b> — базовый контейнер</div>
      <div><b>Тяжёлый</b> — тёмные скобы, вдвоём намного быстрее; +100 за совместный перенос</div>
      <div>
        <b>Магнитный</b> — притягивает соседей. Оставьте на фиолетовом сканере слева до заполнения
        полосы
      </div>
      <div>
        <b>Летучий</b> — красная лампа. Голубой охладитель справа подготавливает груз; Q снижает
        нагрев
      </div>
      <div><b>Команда</b> — передача другому роботу +60, охлаждение груза напарника +80.</div>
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
