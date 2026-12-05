# Технологический стек

Версии и диапазоны берутся из манифестов, а не из lock-файлов. Точные разрешённые версии и транзитивные зависимости определяет package-lock.json.

| Компонент | Версия | Назначение |
|---|---|---|
| Vue | <span hidden data-doc-marker="stack-vue:start"></span>`3.5.22`<span hidden data-doc-marker="stack-vue:end"></span> | интерфейс |
| Pinia | <span hidden data-doc-marker="stack-pinia:start"></span>`3.0.3`<span hidden data-doc-marker="stack-pinia:end"></span> | состояние UI |
| Vue Router | <span hidden data-doc-marker="stack-router:start"></span>`4.5.1`<span hidden data-doc-marker="stack-router:end"></span> | навигация |
| Trystero | <span hidden data-doc-marker="stack-trystero:start"></span>`0.27.0`<span hidden data-doc-marker="stack-trystero:end"></span> | P2P транспорт |
| TypeScript | <span hidden data-doc-marker="stack-typescript:start"></span>`5.9.3`<span hidden data-doc-marker="stack-typescript:end"></span> | strict TS |
| Vite | <span hidden data-doc-marker="stack-vite:start"></span>`7.2.2`<span hidden data-doc-marker="stack-vite:end"></span> | сборка |
| vue-tsc | <span hidden data-doc-marker="stack-vue-tsc:start"></span>`3.1.1`<span hidden data-doc-marker="stack-vue-tsc:end"></span> | проверка Vue |
| ESLint | <span hidden data-doc-marker="stack-eslint:start"></span>`9.39.1`<span hidden data-doc-marker="stack-eslint:end"></span> | общий lint |
| Prettier | <span hidden data-doc-marker="stack-prettier:start"></span>`3.6.2`<span hidden data-doc-marker="stack-prettier:end"></span> | форматирование |

Game и Engine подключаются как локальные file: пакеты. WebGL с Canvas2D fallback. [Генератор версий](../../generators/sections/generate-docs-versions.md).
