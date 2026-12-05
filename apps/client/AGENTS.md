# AGENTS — клиент

Общие правила: [корневой AGENTS.md](../../AGENTS.md). Все пути к исходникам и npm-команды относительны apps/client, документация находится в корневом docs/.

Не считайте непроверенную функцию рабочей. Vue разрешён ADR-012; не добавляйте ECS без ADR. Источник истины — game/world/types.ts и game/world/step.ts; не переносите физику в рендерер, UI или сетевой код. Для новых сообщений обновите версию протокола, runtime-валидацию и тесты. Сохраняйте 60 Hz simulation tick и ограничения размера сообщений. Новые механики — тип, конфигурация, обработка в game/systems или game/mechanics, отображение, тесты, документация. Учитывайте освобождение ресурсов; проверяйте отсутствие ошибок консоли. Обновляйте CHANGELOG, PROJECT_STATE и KNOWN_ISSUES, фиксируйте фактические результаты команд. Коммиты атомарные: feat/fix/test/docs/chore. Перед PR выполните format, lint, typecheck, unit, build, E2E; live P2P отдельно. Не объявляйте деплой без ссылки и фактического подтверждения.


Core не импортирует Game, App или Engine. Платформенные инструменты не содержат настроек игры, транспорт не валидирует игровые сообщения, клавиатура не определяет игровые действия. Автономная сборка использует Vite; проверяйте её при добавлении runtime-модулей.

Engine не импортирует World, Parcel, Game, App или сетевой протокол. Рендерер получает RenderScene; конкретные модели и цвета формируются в game/presentation. Game владеет правилами, порядком систем, массами и конфигурацией сцены.

Не меняйте порядок вызовов game/world/step.ts без ADR и регрессионного теста. Config не зависит от App, Game, Engine или Core. Game не зависит от App. Сетевой протокол v1 не менять при перемещении файлов.

Main только запускает app/setup/bootstrap.ts. Не помещайте игровую симуляцию или транспорт в экранные модули. View и overlay не владеют игровой моделью, настройки и навигация отделены от session controller. Vue/Pinia/Vue Router введены ADR-012; World, Network и Renderer не помещать в реактивные stores. Контроллер обращается к UI через состояние и типизированные действия, не импортирует views/overlays. Hash #room= зарезервирован для приглашений; маршрутизатор использует memory history.

Публичные границы: App → Game/Core/Config; Game → Engine/Core/Config; Engine → Core/Config; Core → Config. Используйте index.ts при импорте Core, Engine или Game извне; внутри слоя не импортируйте собственный barrel. App не импортирует Engine. Feature не импортирует другие features, views или overlays; shared и domain не зависят от UI. Store не управляет DOM и симуляцией. Представления используют SessionActions, а не runtime provider. Циклы запрещены, включая типовые. Проверяйте npm run lint, npm run architecture:check и npm run test:architecture; правила зафиксированы в scripts/architecture/policy.mjs. Исключения требуют ADR и теста, а не отключения проверок.

## Skills клиента

Используйте `.ai-core/client/skills/` относительно корня репозитория. [Карта навыков и подключение](../../docs/agents/sections/client-skills.md), [правила поддержки](../../docs/agents/rules/skills.md). Если плагин не установлен, прочитайте нужный SKILL.md напрямую. Не считайте локальную установку обязательной для сборки игры.

| Задача | Skill |
|---|---|
| Архитектура и владение модулями | `game-architecture` |
| Механики и баланс | `game-design` |
| Физика и детерминизм | `game-physics` |
| P2P и синхронизация | `game-networking` |
| WebGL / Canvas | `game-rendering` |
| UI/UX и взаимодействия | `ui-ux-design` |
| Анимация и обратная связь | `ui-animation` |
| Визуальный аудит | `visual-review` |
