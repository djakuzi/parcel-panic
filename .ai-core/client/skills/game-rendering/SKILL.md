---
name: game-rendering
description: >-
  WebGL, Canvas fallback, ортографическая камера, нейтральные render commands, процедурная геометрия и GPU/CPU производительность. Use for rendering implementation or troubleshooting, not menu UX.
---

# Game Rendering

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай `AGENTS.md` и `apps/client/AGENTS.md`; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/client/architecture/sections/architecture.md`
- `docs/client/interface/sections/design-system.md`
- `docs/client/projectState/sections/known-issues.md`
- `apps/client/src/engine/renderer/renderer.ts`
- `apps/client/src/engine/renderer/types.ts`
- `apps/client/src/game/presentation/scene.ts`
- `apps/client/src/game/presentation/interpolate.ts`
- `apps/client/src/game/session/runtime.ts`

## Порядок работы
1. Разделяй универсальный Renderer и игровые BoxCommand в presentation. Не импортируй World/Parcel в Engine и не меняй World во время отрисовки.
2. Сохрани ортографическую проекцию, читаемость адресов и классов, отличимость манипуляторов, порядок геометрии и соответствие видимой арены физическим границам.
3. При изменении backend проверь resize, масштаб качества, отсутствие WebGL, потерю/освобождение ресурсов и ошибки компиляции шейдеров.
4. Измеряй draw calls, кадры и память на выбранном backend; не заменяй измерения оценками. Не вводи сторонний 3D-фреймворк без решения.

## Проверка результата
- npm test: сцена детерминирована при одинаковом времени, не мутирует World.
- npm run build и npm run build:offline; E2E solo и скриншоты WebGL/Canvas, если доступно.
- Указывай backend, устройство, разрешение, quality и фактические замеры. CPU fallback не подтверждает GPU.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- game-physics — границы симуляции.
- ui-animation — визуальная динамика.
- visual-review — аудит кадра.
