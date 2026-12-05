# PARCEL PANIC / Sector 07

Экспериментальная 3D-игра о сортировке невозможных грузов. 120 секунд, три терминала, пять классов контейнеров и случайные аварии. Один оператор или два через Trystero/WebRTC. Версия 0.1.0 — играбельный прототип с завершённым одиночным циклом; P2P между двумя браузерными контекстами и публикация подтверждены.

**[Играть онлайн](https://djakuzi.github.io/parcel-panic/)** · [Успешный CI/CD](https://github.com/djakuzi/parcel-panic/actions/runs/47518088883)

## Быстрый запуск

Откройте автономный `standalone.html` из комплекта сборки обычным десктопным браузером. Для одиночной игры интернет не требуется. Для P2P рекомендуется HTTPS (или localhost), интернет и доступ к Nostr-реле; обе сборки включают Vue и Trystero.

Node.js 22+. Все команды клиента выполняются из `apps/client`:

```sh
cd apps/client
npm ci
npm run dev
npm run test:offline
npm test
npm run lint
npm run build
npm run build:offline
npm run preview
npx playwright install chromium
npm run test:e2e
```

Автономный HTML собирается после `npm ci` командой `npm run build:offline` и сохраняется как `apps/client/dist/standalone.html`. Откройте его напрямую: одиночная игра не требует сети. Для обычной сборки используйте `npm run build`, затем `npm run preview`. Модульные тесты без npm-зависимостей по-прежнему доступны через `npm run test:offline` при наличии глобального TypeScript 5+.

## Управление

WASD / стрелки — движение; E — захват/отпускание ближайшего груза; Space — рывок; Q — стабилизирующий импульс; Esc — пауза. Доставьте квоту до истечения 120 секунд, не потеряв целостность станции. Цвет корпуса совпадает с цветом терминала. Отпущенный груз должен остановиться в его пределах.

## Кооператив

Создайте комнату в меню, скопируйте ссылку/код, отправьте напарнику. Гость открывает ссылку или вводит код; хост запускает смену. Только хост считает физику. Если связь прервана, не закрывайте вкладки. Переподключение в том же сеансе предусмотрено, но не проверено на реальной сети. Код — секрет приглашения. Не публикуйте его.

## Структура

Репозиторий организован как монорепозиторий с независимыми приложениями. Игровой клиент находится в `apps/client/`, документация проекта — в `docs/`, CI — в `.github/`. Сайт документации — независимое приложение `apps/documentation/`. Пути ниже относительны `apps/client/`, кроме `docs/`, который расположен в корне.

- `src/game/` — модели, правила, системы, сцена, игровой сеанс и сетевой протокол.
- `src/config/` — параметры матча и P2P.
- `src/engine/` — физика, фиксированный шаг, кадровый цикл, интерполяция, WebGL и Canvas.
- `src/game/presentation/scene.ts` — преобразование World в нейтральные команды рендера.
- `src/game/network/` — игровой протокол и управление P2P-сеансом.
- `src/core/` — независимые инструменты платформы, клавиатура, DOM и Trystero-транспорт.
- `src/main.ts` — точка входа; `src/app/` — экраны, HUD, прикладные сценарии, настройки и запуск. Vue 3, Pinia и Vue Router; World остаётся обычным объектом.
- `tests/`, `e2e/` — проверки; `docs/` — проектные документы.

## Публикация

Исходники: https://github.com/djakuzi/parcel-panic. Клонирование: `git clone https://github.com/djakuzi/parcel-panic.git`.

[CI/CD](https://github.com/djakuzi/parcel-panic/actions): отдельные workflows Client / Verify, Client / P2P, Documentation / Verify, AI / Verify для development и ручного запуска. В PR и main единый Pages / Verify and deploy вызывает все четыре проверки на одном revision, объединяет их артефакты и сохраняет pages-preview. Публикация возможна только из main после успешной сборки и браузерного smoke объединённого артефакта. Используются независимые lockfile и npm ci; исходники в CI не меняются. [Подробности CI/CD](docs/workflow/sections/deployment.md).

Игра опубликована: https://djakuzi.github.io/parcel-panic/. GitHub Pages успешно настроен, run 47518088883 завершил verify, live-p2p и deploy. Лицензия публичного проекта должна быть выбрана владельцем.

Подробнее: [состояние](docs/client/projectState/sections/project-state.md), [ограничения](docs/client/projectState/sections/known-issues.md), [архитектура](docs/client/architecture/sections/architecture.md), [правила для агентов](AGENTS.md).

## Архитектурные проверки

`npm run lint` проверяет TypeScript, Vue SFC и граф зависимостей. Отдельно: `npm run architecture:check` и `npm run test:architecture`. Правила: [границы слоёв](docs/client/architecture/rules/dependencies.md).

## Документация

Исходные материалы: [оглавление](docs/index.md). Для локального просмотра:

```sh
cd apps/documentation
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

Сайт собирается из корневых Markdown-файлов, без копирования. Документация включается в единый Pages artifact по пути `/parcel-panic/docs/`. Публикация новой версии ещё не выполнялась.

## AI-инфраструктура

[Skills клиента](docs/agents/sections/client-skills.md) в `.ai-core/client/skills/` подключаются через локальные marketplace Claude Code и Codex. Это инструкции для coding agents, не runtime-зависимости игры. Проверка метаданных, ссылок и структуры из корня: `node --test .ai-core/tests/skills.test.mjs`.
