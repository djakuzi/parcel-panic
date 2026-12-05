# Работа над проектом

Руководство разработчика Parcel Panic.

[О проекте](./README.md) · [Документация development](https://djakuzi.github.io/parcel-panic/docs/development/) · [Issues](https://github.com/djakuzi/parcel-panic/issues)

## Порядок работы

1. **Подготовка.** Обновить development, определить область и прочитать AGENTS.md.
2. **Ветка.** Feature/bugfix от development, срочный production hotfix от main.
3. **Разработка.** Соблюдать границы и обновлять соответствующие документы, не менять несвязанные модули.
4. **Проверка.** Проверить затронутые модули и downstream потребителей.
5. **Интеграция.** Зафиксировать фактические результаты CI, ограничения и изменения поведения. Использовать PR template; прямое обновление стабильной ветки только по согласованию владельца и после проверки.

## Общие правила

| Задача | Документ |
|---|---|
| Стиль TypeScript | [Code Style](./docs/project/code/rules/code-style.md) |
| Форматирование | [Formatting](./docs/project/code/rules/code-formatting.md) |
| Проверки | [Verification](./docs/project/code/rules/code-verification.md) |
| CI/CD | [GitHub Actions](./docs/project/workflow/sections/deployment.md) |
| Документация | [Правила](./docs/project/workflow/rules/documentation.md) |
| AI-агенты | [Skills](./docs/project/agents/rules/skills.md) |

## Правила отдельных областей

- [Client](./docs/apps/client/index.md) — [AGENTS](./apps/client/AGENTS.md), [проверки](./docs/apps/client/code/rules/code-verification.md), [генераторы](./docs/apps/client/generators/index.md).
- [Engine](./docs/engine/index.md) — [AGENTS](./engine/AGENTS.md), [проверки](./docs/engine/sections/verification.md).
- [Game](./docs/game/index.md) — [AGENTS](./game/AGENTS.md), [проверки](./docs/game/sections/verification.md).
- [Documentation](./docs/apps/documentation/index.md) — [AGENTS](./apps/documentation/AGENTS.md).

## Проверки перед интеграцией

| Область | Рабочая папка | Команда |
|---|---|---|
| Engine | корень | npm run verify:engine |
| Game | корень | npm run verify:game |
| Client | корень | npm run verify:client |
| Documentation | apps/documentation | npm run typecheck, npm run build, npm run test:site |
| AI | корень | node --test .ai-core/tests/skills.test.mjs |

Установить зависимости через npm ci в корне и нужных приложениях. Изменение package.json сопровождается lockfile и проверкой генератора версий. CI не исправляет исходники. Не коммитить секреты, коды комнат и артефакты.
