---
name: game-physics
description: >-
  Физическая реализация движения, тяги, импульсов, трения, массы, радиусов, коллизий, магнитов и стабилизации. Use when tuning or debugging deterministic planar simulation in Parcel Panic.
---

# Game Physics

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай `AGENTS.md` и `apps/client/AGENTS.md`; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/client/game/sections/game-mechanics.md`
- `docs/client/architecture/sections/architecture.md`
- `docs/client/testing/sections/testing.md`
- `apps/client/src/engine/physics/body.ts`
- `apps/client/src/engine/physics/collision.ts`
- `apps/client/src/game/world/step.ts`
- `apps/client/src/game/systems/players.ts`
- `apps/client/src/game/systems/parcels.ts`
- `apps/client/src/game/systems/collisions.ts`
- `apps/client/src/game/mechanics/`

## Порядок работы
1. Воспроизведи дефект на фиксированных seed, input и dt; запиши начальное состояние, последовательность тиков и результат.
2. Отделяй универсальные операции над PhysicsBody от игровых масс, тяги, энергии и правил доставки. Модель физически планарная XZ; высота рендера не создаёт вертикальную динамику.
3. Не связывай симуляцию с FPS. Сохрани порядок систем, ограничения шага, крайние случаи нулевого расстояния, границ и совместного захвата.
4. Изменение коэффициентов — изменение баланса: сверяй согласованные параметры, не добавляй физический движок ради одного эффекта.

## Проверка результата
- Тестируй детерминизм, конечность координат и скоростей, столкновения, границы, отпускание и совместное удержание.
- npm test; npm run typecheck; сценарии с одинаковым seed и вводом.
- Измеряй длительность тика и длительный прогон; не обещай 60 FPS без замеров.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- game-design — баланс.
- game-rendering — визуализация, не физика.
