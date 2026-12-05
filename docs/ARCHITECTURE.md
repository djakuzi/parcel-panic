# Архитектура

Клиент расположен в `apps/client/`. Все пути к исходному коду в этом документе относительны каталогу клиента. Выделен `src/core/`: платформенные инструменты, DOM, клавиатура и сетевой транспорт. Выделены Core, Engine, Game и Config; App использует Vue, Pinia, Vue Router и выделенные слои view, features, stores, router, setup и overlay. Core не импортирует игровые или прикладные модули.

Доменная модель — типизированные массивы World/Player/Parcel и системы-функции вместо универсального ECS. Направление зависимостей: main → game/engine/core/config; game → engine/core/config; config не импортирует остальные слои. Engine не импортирует игровую модель. World не зависит от DOM, GPU, WebRTC или storage. TypeScript strict. Сцена — одна игровая арена; screen/view — простой конечный автомат home/solo/multi/lobby/play/pause/settings/help/disconnect/result. AI отсутствует (противников нет). `step` мутирует только переданную модель; seed LCG хранится в ней. `requestAnimationFrame` аккумулирует dt, фиксированный шаг 1/60, ограничение догоняющих шагов. Система обновляет действия, движение, тягу, силы, столкновения, доставку, спавн, события и результат. Рендерер преобразует состояние в трёхмерные коробки и проецирует их ортографически. GPU: один буфер, одна программа, один draw call, depth test. CPU fallback: сортировка коробок, три видимых грани. UI берёт данные из World, обновляется не чаще ~12.5 Hz. Аудио — осциллятор на событие; localStorage хранит настройки и рекорд. `Network` реализует transport adapter; `protocol` не доверяет payload. `interpolate` не изменяет авторитетную модель. Сетевой гость не симулирует физику.

## Добавление механики
Добавьте тип/настройку в game/entities или config, обработку в game/systems или mechanics, тесты, представление в game/presentation и подсказку в UI. Сохраните независимость домена. Добавление типа груза требует KINDS, mass/radius, spawn и protocol. Для новой сцены выделите описание границ/терминалов в конфигурацию уровня, затем передавайте его ядру и рендеру; пока единственная конфигурация сцены — game/scenes/sector07.ts. Отделите UI и Input, если main станет существенно больше. Для нескольких уровней целесообразны SceneManager, отдельные игровые системы и data-driven компоненты. Event Bus и Command Pattern вводить при росте числа потребителей, не заранее.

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

## App (6.1)

`main.ts` вызывает bootstrap. Setup запускает контроллер и регистрирует освобождение ресурсов. `features/session/controller.ts` владеет прикладным жизненным циклом и обычными (нереактивными) World/Network/Renderer. `features/matchInput` и `matchSetup` изолируют ввод и выбор сложности. `view`, `overlay`, `layouts` и `shared/components` содержат DOM-представление; `stores/preferences` хранит настройки и рекорд; `router/viewState` — типизированная навигация по экранам. Переходный контроллер сессии вызывает DOM-view напрямую; на этапе Vue это направление зависимости будет заменено контрактом состояния/действий. В следующей итерации DOM-представление будет заменено Vue, состояние настроек — Pinia, маршрутизация — Vue Router с сохранением старых ссылок приглашения.

## App (6.2)

Vue 3 SFC и Composition API; Pinia stores/preferences и sessionUi хранят настройки, навигационное состояние, результат и скалярный HUD snapshot. World, Network, FixedStep и Renderer принадлежат providers/sessionController, не попадают в Pinia или deep reactivity. Контроллер не импортирует views, layouts или overlays; компоненты вызывают контракт SessionActions через injection. HUD projection обновляется с прежним интервалом ~80 мс. Vue Router использует memory history, поскольку hash зарезервирован для старого приглашения #room=...; для отдельного HTML и GitHub Pages нет дополнительных маршрутов сервера. Компоненты используют те же CSS классы и DOM ID. Стили перемещены в app/shared/styles. 

Vite компилирует Vue SFC; vue-tsc проверяет TypeScript и шаблоны. Автономная сборка использует Vite с inlineDynamicImports и встраивает CSS и JS в один HTML, а чистые модульные тесты компилируются отдельным tsconfig.tests.json без Vue-зависимостей. ESLint пока проверяет .ts; проверка SFC через vue-tsc и Prettier, правила ESLint для Vue запланированы на этапе архитектурных ограничений.
