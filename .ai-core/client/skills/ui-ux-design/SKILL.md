---
name: ui-ux-design
description: >-
  Проектирование и реализация экранов меню, лобби, HUD, настроек, инструктажа и результатов, доступность и игровая читаемость. Use when changing interaction flows or designing new UI.
---

# UI/UX Design

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай AGENTS.md и инструкции затронутого модуля; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/apps/client/interface/sections/design-system.md`
- `docs/game/sections/game-design.md`
- `docs/apps/client/architecture/rules/dependencies.md`
- `docs/apps/client/code/rules/code-style.md`
- `apps/client/src/app/view/`
- `apps/client/src/app/overlay/`
- `apps/client/src/app/shared/components/`
- `apps/client/src/app/shared/styles/index.css`
- `apps/client/src/match/session/hud.ts`

## Порядок работы
1. Определи экран, цель игрока, основной action и последовательность состояний: ожидание, disabled, ошибка, соединение, пауза, результат. Сохраняй согласованную визуальную систему Sector 07.
2. Компоненты Vue используют Pinia DTO и SessionActions; не управляют World, Engine или Network. Переиспользуй AppPanel/AppButton, не создавай зависимость между features.
3. У HUD приоритеты — время, квота, целостность, энергия, статус удержания и события. Не закрывай игровую арену, не полагайся только на цвет.
4. Проверь фокус, контраст, читаемость длинного текста и действия с клавиатуры. Не перехватывай ввод поля формы. Preserve #room=, существующие ID E2E или обнови тесты осознанно.
5. Не обещай mobile/touch, remap или интерактивный туториал, пока они не реализованы.

## Проверка результата
- npm run lint; npm run typecheck; npm test; npm run test:e2e.
- Скриншоты menu/lobby/game/pause/result при репрезентативных desktop-размерах, ошибки и disabled; проверь prefers-reduced-motion.
- Сравни до/после и обозначь ограничения доступности.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- ui-animation — движение и обратная связь.
- visual-review — независимый аудит.
