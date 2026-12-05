# Архитектура

Клиент расположен в `apps/client/`. Все пути к исходному коду в этом документе относительны каталогу клиента. Выделен `src/core/`: платформенные инструменты, DOM, клавиатура и сетевой транспорт. Выделены Core, Engine, Game и Config; App использует Vue, Pinia, Vue Router и выделенные слои view, features, stores, router, setup и overlay. Core не импортирует игровые или прикладные модули.

Доменная модель — типизированные массивы World/Player/Parcel и системы-функции вместо универсального ECS. Направление зависимостей: main → app → game/core/config; game → engine/core/config; engine → core/config; core → config; config не импортирует остальные слои. Engine не импортирует игровую модель. World не зависит от DOM, GPU, WebRTC или storage. TypeScript strict. Сцена — одна игровая арена; screen/view — простой конечный автомат home/solo/multi/lobby/play/pause/settings/help/disconnect/result. AI отсутствует (противников нет). `step` мутирует только переданную модель; seed LCG хранится в ней. `requestAnimationFrame` аккумулирует dt, фиксированный шаг 1/60, ограничение догоняющих шагов. Система обновляет действия, движение, тягу, силы, столкновения, доставку, спавн, события и результат. Рендерер преобразует состояние в трёхмерные коробки и проецирует их ортографически. GPU: один буфер, одна программа, один draw call, depth test. CPU fallback: сортировка коробок, три видимых грани. UI берёт данные из World, обновляется не чаще ~12.5 Hz. Аудио — осциллятор на событие; localStorage хранит настройки и рекорд. `Network` использует transport adapter; `protocol` не доверяет payload. `interpolate` не изменяет авторитетную модель. Сетевой гость не симулирует физику.

## Добавление механики
Добавьте тип/настройку в game/entities или config, обработку в game/systems или mechanics, тесты, представление в game/presentation и подсказку в UI. Сохраните независимость домена. Добавление типа груза требует KINDS, mass/radius, spawn и protocol. Для новой сцены выделите описание границ/терминалов в конфигурацию уровня, затем передавайте его ядру и рендеру; пока единственная конфигурация сцены — game/scenes/sector07.ts. UI и привязки ввода находятся в app, общая клавиатурная инфраструктура — в core. Для нескольких уровней целесообразны SceneManager, отдельные игровые системы и data-driven компоненты. Event Bus и Command Pattern вводить при росте числа потребителей, не заранее.

## Core

- `core/platform/tool/audio` — синтез тона и закрытие AudioContext; настройка звука находится в Pinia app/stores/preferences.ts.
- `core/platform/tool/storage` — JSON persistence с fallback; ключи прогресса принадлежат приложению.
- `core/platform/tool/clipboard` — запись текста; приглашение и prompt принадлежат приложению.
- `core/input/keyboard.ts` — состояние клавиш, подписки, сброс при blur/visibilitychange и dispose. Привязки действий находятся в app/features/matchInput/controls.ts.
- `core/dom` — поиск DOM-элементов.
- `core/network/types.ts`, `core/network/adapters/trystero` — нейтральный транспорт сырого текста, соединение, события и очистка. Игровой handshake, резервирование peer, лимиты, валидация, роли и backpressure остаются в game/network/session.ts и protocol.ts. Формат сообщений не менялся.

## Engine

- `engine/loop/fixedStep.ts` — аккумулятор и лимит шагов; `frameLoop.ts` — requestAnimationFrame, ограничение dt и остановка. Значение DT=1/60 остаётся в config/configs/game.ts.
- `engine/physics/body.ts` — плоское физическое тело и интегрирование; `collision.ts` — расстояние, границы, импульсные столкновения без игровых типов. Массы, радиусы и правила сил остаются в World.
- `engine/interpolation/blendBody.ts` — универсальное смешивание позиций; сопоставление игровых объектов по id находится в game/presentation/interpolate.ts.
- `engine/renderer/renderer.ts` — WebGL и Canvas fallback, работает только с RenderScene из types.ts. `game/presentation/scene.ts` формирует команды BoxCommand для арены, игроков, грузов и терминалов. Цвета, формы, порядок геометрии и проекция сохранены.
- Камера и два графических backend пока реализованы внутри Renderer; отдельные модули вводятся при объективной необходимости. Физический движок остаётся планарным.

## Game

`game/world/step.ts` — единственная точка последовательной симуляции: таймеры и события → игроки (захват, движение, рывок, стабилизация) → грузы → столкновения → доставка и разрывы → появление грузов → результат. Порядок обхода объектов сохранён; температура, силы, доставка и победа работают с одной моделью World. Состояние и создание мира отделены от исполнения шага.

`game/session/authoritative.ts` выполняет фиксированные шаги хоста и подменяет просроченный ввод нейтральным, сохраняя счётчики действий. Orchestration UI и сетевого расписания находится в app/providers/sessionController.ts. `game/network/` хранит протокол v1 и правила подключения; Core передаёт сырые сообщения. `config/configs/` — базовые параметры игры и сети. `game/scenes/sector07.ts` — границы и терминалы. Остальные локальные коэффициенты сохраняются рядом с соответствующими механиками; универсальный ECS не вводится.

## App

Vue 3 SFC и Composition API; Pinia stores/preferences и sessionUi хранят настройки, навигационное состояние, результат и скалярный HUD snapshot. World и Network принадлежат providers/sessionController, FixedStep, FrameLoop и Renderer инкапсулированы game/session/runtime; все они находятся вне Pinia и deep reactivity. Контроллер не импортирует views, layouts или overlays; компоненты вызывают контракт SessionActions через injection. HUD projection обновляется с прежним интервалом ~80 мс. Vue Router использует memory history, поскольку hash зарезервирован для старого приглашения #room=...; для отдельного HTML и GitHub Pages нет дополнительных маршрутов сервера. Компоненты используют те же CSS классы и DOM ID. Стили перемещены в app/shared/styles.

Vite компилирует Vue SFC; vue-tsc проверяет TypeScript и шаблоны. Автономная сборка использует Vite с inlineDynamicImports и встраивает CSS и JS в один HTML, а чистые модульные тесты компилируются отдельным tsconfig.tests.json без Vue-зависимостей. ESLint проверяет TypeScript и Vue SFC (flat/essential, TS parser, no-v-html); vue-tsc проверяет типы и шаблоны, Prettier — формат.

## Границы слоёв и публичные API

| Источник | Разрешённые слои |
| --- | --- |
| main.ts | app/setup/bootstrap.ts |
| app | app, game, core, config |
| game | game, engine, core, config |
| engine | engine, core, config |
| core | core, config |
| config | config |

Внешние потребители Core, Engine, Game импортируют только соответствующий index.ts; внутри слоя разрешены локальные импорты, в том числе прямые импорты leaf-модулей. Config предоставляет отдельные конфигурационные модули. Game runtime скрывает API движка и объединяет fixed step, frame loop, renderer и интерполяцию. App controller не импортирует Engine и управляет runtime через game/index.ts. Изменение порядка симуляции и формата протокола не предусмотрено.

В App: setup компонует; router выбирает view/overlay; layouts собирают представления; view и overlay используют features, shared, stores и domain; доступ к providers ограничен sessionActions.ts. Feature не импортирует соседний feature, view/overlay/layout/provider; stores используют domain/shared и не импортируют UI, а shared не импортирует вышестоящие области. Domain не импортирует фреймворки или Core, допускает только типы публичного Game API и Config. Game runtime доступен только sessionController. Trystero доступен только своему Core-адаптеру; Vue, Pinia и Vue Router — только App вне domain.

`scripts/check-architecture.mjs` анализирует локальные зависимости через TypeScript AST и Vue SFC parser. Контролируются imports, exports from, import type, литеральные dynamic import и require. Циклы запрещены, в том числе type-only. Неразрешённые пути, нелитеральные зависимости и import.meta.glob требуют явного изменения политики. CSS-файлы включены как конечные узлы, их внутренние @import не анализируются. Это статическая проверка известных синтаксических форм, не доказательство отсутствия всех возможных runtime-зависимостей. Политика: scripts/architecture/policy.mjs; тесты: tests/architecture.test.mjs. Запускается из npm run lint, регрессии — npm run test:architecture и npm test.
