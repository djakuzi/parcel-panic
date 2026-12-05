---
name: engine-architecture
description: >-
  Границы headless и browser Engine, физика, fixed step, техническое время, нейтральные команды рендера. Use for engine public contracts and portability.
---

# engine-architecture

Сначала прочитай AGENTS.md и инструкции затронутых модулей. Пути от корня; меняй только согласованную область.

## Источники
- `docs/engine/sections/engine-flow.md`
- `docs/engine/sections/physics.md`
- `docs/engine/sections/rendering.md`
- `engine/src/index.ts`
- `engine/src/browser/index.ts`

## Порядок работы
1. Engine не знает о правилах игры, Match, App, сети или пользовательском вводе.
2. Headless API не загружает DOM, браузерный цикл и рендерер; browser API отделён.
3. Сохраняй численные формулы, тайминги, нейтральные типы и порядок ресурсов, не добавляй ECS/Three.js без решения.

## Проверка результата
- npm run verify:engine и verify:game из корня, architecture:check.
- При графических изменениях — клиентский build, E2E и отдельная проверка backend.

## Связанные skills
- game-physics — смежная область.
- game-rendering — смежная область.
- game-architecture — смежная область.
