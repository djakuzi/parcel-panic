# AGENTS — репозиторий

Parcel Panic: браузерная P2P-игра, монорепозиторий без npm Workspaces. Root — общие инструменты; Client и Docusaurus имеют собственные lockfile. Game и Engine — независимые локальные пакеты.

- [Client](apps/client/AGENTS.md)
- [Engine](engine/AGENTS.md)
- [Game](game/AGENTS.md)
- [Documentation](apps/documentation/AGENTS.md)
- [Правила кода](docs/project/code/index.md)
- [Процесс](docs/project/workflow/index.md)
- [AI](docs/project/agents/index.md)

1. Перед изменениями проверьте ветку и затронутый модуль; читайте соответствующий AGENTS и skill.
2. Сохраняйте поведение, протокол v3, порядок тика и текущие приглашения, если не согласовано иное. Не добавляйте сервер, ECS, Three.js и мобильные платформы без решения.
3. Только публичные API; Game не импортирует клиент или browser Engine. Match владеет сетевой сессией, App — интерфейсом.
4. npm ci в корне и затронутых приложениях; verify:engine, verify:game, verify:client и полный Pages gate. CI не пишет исходники.
5. Документация по владельцам в docs/project, docs/apps, docs/engine, docs/game. Сохраняйте публичные маршруты; обновляйте ADR и состояние по фактам.
6. Skills по областям в .ai-core/{client,game,engine}. Фактическую установку не подменяйте статическим тестом.
