# Стиль

TypeScript strict; явные типы публичных границ; unknown на сетевой границе; не использовать any. Имена типов PascalCase, функций camelCase, констант UPPER_CASE. Модули ESM, расширение .js в TS-импортах для автономной компиляции. Форматирование Prettier, ESLint recommended TypeScript. Исходный снимок создан без доступа к Prettier: перед первым push выполнить npm run format, проверить diff и зафиксировать. Не меняйте standalone вручную — он генерируется из исходников. Изменения API сопровождайте тестами и ADR. Не размещайте чувствительные данные в localStorage.
