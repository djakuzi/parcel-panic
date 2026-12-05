# Стиль

TypeScript strict; явные типы публичных границ; unknown на сетевой границе; не использовать any. Имена типов PascalCase, функций camelCase, констант UPPER_CASE. Модули ESM, расширение .js в TS-импортах для автономной компиляции. Форматирование Prettier, ESLint recommended TypeScript. Запускайте npm run format и npm run format:check из apps/client; проверяйте diff перед коммитом. Не меняйте standalone вручную — он генерируется из исходников. Изменения API сопровождайте тестами и ADR. Не размещайте чувствительные данные в localStorage.

Vue-компоненты: SFC, `<script setup lang="ts">`, типизированные props, emits и model. Не использовать `v-html` для сетевых данных. UI получает скалярные DTO из Pinia, а не реактивный World. Не импортировать представления из контроллера сессии. Проверка TS и Vue-шаблонов — vue-tsc; форматирование SFC — Prettier.
