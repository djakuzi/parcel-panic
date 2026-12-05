# Подготовка окружения

Node.js 22.12 или новее, npm, Git, Chromium для E2E. Команды из корня репозитория:

```sh
cd apps/client
npm ci
npm run dev
```

Для production: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run build:offline`. Для E2E установите Chromium через `npx playwright install chromium` и выполните `npm run test:e2e`. Автономный HTML — `dist/standalone.html`; для P2P рекомендуется HTTPS или localhost.

Подробнее: [тестирование](../testing/index.md), [публикация](../../../project/workflow/sections/deployment.md).
