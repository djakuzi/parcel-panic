# Подготовка окружения

## Требования

- Node.js клиента: <span hidden data-doc-marker="node-client:start"></span>`>=22.12.0`<span hidden data-doc-marker="node-client:end"></span>.
- Node.js общих инструментов: <span hidden data-doc-marker="node-tooling:start"></span>`^22.13.0 || >=24.0.0`<span hidden data-doc-marker="node-tooling:end"></span>.
- npm из поставки Node.js, Git, Chromium для E2E.

Используйте Node.js, удовлетворяющий обоим требованиям. Версии автоматически поддерживаются [генератором](../generators/sections/generate-docs-versions.md).

## Установка

```sh
npm ci
cd apps/client
npm ci
npm run doctor
npm run dev
```

Production: npm run lint, npm run typecheck, npm test, npm run build, npm run build:offline. Для E2E установите Chromium через npx playwright install chromium и выполните npm run test:e2e. Автономный HTML — dist/standalone.html. P2P требует HTTPS или localhost.

[Проверки](../code/rules/code-verification.md) · [Технологический стек](../architecture/sections/stack.md) · [Публикация](../../../project/workflow/sections/deployment.md).
