---
name: game-architecture
description: >-
  Проектирование и ревью границ App, Game, Engine, Core, Config, публичных API, игрового runtime и порядка систем. Use when changing module ownership, architecture or dependency direction in Parcel Panic.
---

# Game Architecture

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай AGENTS.md и инструкции затронутого модуля; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/apps/client/architecture/sections/architecture.md`
- `docs/apps/client/architecture/rules/dependencies.md`
- `docs/project/workflow/sections/decisions.md`
- `docs/apps/client/testing/sections/testing.md`
- `scripts/architecture/policy.mjs`
- `apps/client/src/match/runtime/runtime.ts`
- `game/src/world/step.ts`

## Порядок работы
1. Определи владельца поведения: App — интерфейс, Match — сеанс и P2P, Game — симуляция, Engine — техника, Core — клиентская инфраструктура.
2. Проверь публичные index.ts и все потребители. Не импортируй внутренности другого слоя и собственный barrel из leaf-модуля. Не создавай пустые папки или абстракции без потребителя.
3. Сохрани порядок step, фиксированный шаг и wire format при чистом рефакторинге. World и Network не помещай в реактивность Vue.
4. При изменении контракта опиши причину, затронутые модули, совместимость и ADR. Не вводи ECS, сервер или зависимости без согласования.

## Проверка результата
- npm run architecture:check; npm run test:architecture; npm run lint; npm run typecheck.
- npm test и обе сборки; при затрагивании runtime — E2E и live P2P.
- Отделяй статически проверенные импорты от произвольных runtime-связей.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- game-physics — физические инварианты.
- game-networking — authority и wire format.
- game-rendering — представление сцены.
