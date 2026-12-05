---
name: ui-animation
description: >-
  Анимации UI, HUD, переходов, визуальные эффекты игрового состояния и reduced motion. Use for motion design, timing, feedback and animation performance without changing simulation.
---

# UI Animation

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай AGENTS.md и инструкции затронутого модуля; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/apps/client/interface/sections/design-system.md`
- `docs/apps/client/architecture/sections/architecture.md`
- `docs/apps/client/testing/sections/testing.md`
- `apps/client/src/app/shared/styles/index.css`
- `apps/client/src/app/view/game/GameHud.vue`
- `apps/client/src/match/presentation/scene.ts`
- `engine/src/browser/frameLoop.ts`

## Порядок работы
1. Определи сигнал: подтверждение действия, изменение ресурса, предупреждение или переход. Анимация должна помогать распознать причину, а не задерживать управление.
2. Используй transform/opacity для интерфейса там, где это подходит; избегай ненужных layout/reflow. Уважай prefers-reduced-motion и не скрывай критичные предупреждения.
3. Визуальное время не изменяет fixed tick, таймер матча, пороги механик или сетевые snapshots. Не добавляй реактивное обновление World на каждый кадр.
4. Проверь быстрое повторение действия, переключение экрана, pause/resume, потерю соединения и освобождение ресурсов. Не вводи motion SDK без необходимости.

## Проверка результата
- npm run lint; npm run typecheck; npm run build; npm run test:e2e.
- Снимки/запись до и после, reduced motion, отсутствие мерцаний и блокирующих переходов.
- Измеряй производительность на целевом backend, не называй плавность доказанной по одному кадру.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- ui-ux-design — смысл действия.
- game-rendering — анимация геометрии.
- visual-review — независимый аудит.
