# Генератор версий документации

| Параметр | Значение |
|---|---|
| Скрипт | apps/client/scripts/generators/generateDocsVersions.mjs |
| Источник | package.json и apps/client/package.json |
| Обновляет | [стек](../../architecture/sections/stack.md) и [требования](../../projectSetup/index.md) |
| Генерация | npm run app:generate:docs-versions |
| Проверка | npm run verify:docs-versions |

Команды из apps/client. Скрипт вычисляет корень относительно import.meta.url. Версии сохраняются как в манифесте. Проверка отклоняет отсутствующие, повторные и неправильно расположенные маркеры, а также устаревшие значения, не изменяя файлы. После обновления манифеста запустите генератор и зафиксируйте изменения Markdown.
