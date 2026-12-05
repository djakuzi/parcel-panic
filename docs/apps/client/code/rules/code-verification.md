# Проверки кода клиента

Из apps/client после npm ci в корне и клиенте.

| Команда | Назначение |
|---|---|
| npm run doctor | Node.js, npm, Git, lockfiles |
| npm run verify:docs-versions | Актуальность версий без записи |
| npm run format:check | Prettier |
| npm run lint | ESLint и архитектурные границы |
| npm run typecheck | Vue TS и шаблоны |
| npm test | Vitest и архитектурные тесты |
| npm run build | Vite production |
| npm run build:offline | автономный HTML |
| npm run test:e2e | Chromium |

Live P2P: PP_LIVE_P2P=1 npm run test:e2e -- --grep "two real P2P contexts". Исправления запускаются отдельно. [Общие правила](../../../../project/code/rules/code-verification.md).
