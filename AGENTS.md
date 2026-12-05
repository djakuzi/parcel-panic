# AGENTS — репозиторий

Parcel Panic — монорепозиторий. Клиент — [apps/client](apps/client/AGENTS.md), проектная документация — [docs](docs/client/projectState/sections/project-state.md), CI — .github. Клиентские skills находятся в `.ai-core/client/skills/`; [карта навыков](docs/agents/sections/client-skills.md). Сайт документации — [apps/documentation](apps/documentation/AGENTS.md).

1. Команды npm выполняются в каталоге затронутого приложения (`apps/client` или `apps/documentation`); у каждого свой lockfile.
2. Перед изменениями изучите README, [состояние проекта](docs/client/projectState/sections/project-state.md), [ограничения](docs/client/projectState/sections/known-issues.md), [ADR](docs/workflow/sections/decisions.md) и инструкции затронутого приложения.
3. Рабочие ветки создаются от development; main — опубликованная стабильная версия. Не сливайте изменения без проверок.
4. Изменения должны быть атомарными и сохранять поведение, если задача не предусматривает его изменение. Коммиты: feat/fix/refactor/test/docs/chore/ci.
5. Обновляйте CHANGELOG, PROJECT_STATE и KNOWN_ISSUES по фактическому состоянию. Не объявляйте тест или деплой успешным без подтверждения.
6. Не добавляйте сервер, БД или платные реле. Новые зависимости и архитектурные решения фиксируйте в ADR.
7. Документацию храните в корневом docs/, руководствуйтесь [правилами документации](docs/workflow/rules/documentation.md). Не копируйте Markdown в приложение Docusaurus.

8. Выберите профильный skill по задаче; инструкции AGENTS и документация остаются источником правил. Не переносите skills между приложениями или не меняйте их в рамках несвязанной задачи без объяснения и согласования.

9. CI/CD: [единый Pages pipeline](docs/workflow/sections/deployment.md) проверяет клиент, P2P, документацию, AI и сборку общего артефакта. Не добавляйте отдельный deploy приложения поверх Pages, автоматические коммиты CI или повышенные права без необходимости. Не обходите упавшие проверки.
