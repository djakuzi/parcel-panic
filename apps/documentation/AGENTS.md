# AGENTS — документация

Общие инструкции: [AGENTS.md](../../AGENTS.md). Источники находятся в корневом [docs](../../docs/index.md). Соблюдайте [правила документации](../../docs/workflow/rules/documentation.md).

Приложение Docusaurus имеет собственный package.json и package-lock.json. Не импортируйте клиентский runtime или CSS. Не создавайте копии Markdown. При изменении структуры обновляйте sidebars.ts и относительные ссылки. Проверяйте `npm ci`, `npm run typecheck`, `npm run build` и `npm run test:site`. Не публикуйте сайт отдельным артефактом поверх игры; Pages deployment объединяется на уровне репозитория.
