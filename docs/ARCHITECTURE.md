# Архитектура

Клиент расположен в `apps/client/`. Все пути к исходному коду в этом документе относительны каталогу клиента. Выделен `src/core/`: платформенные инструменты, DOM, клавиатура и сетевой транспорт. Выделен Engine и начат слой game/presentation; декомпозиция App и игровых систем ещё впереди. Core не импортирует игровые или прикладные модули.

Доменная модель — типизированные массивы World/Player/Parcel и системы-функции вместо универсального ECS. Направление зависимостей: main → engine/game presentation/network/world; game presentation → world и типы renderer; world → engine physics/interpolation; network → protocol → world. Engine не импортирует игровую модель. World не зависит от DOM, GPU, WebRTC или storage. TypeScript strict. Сцена — одна игровая арена; screen/view — простой конечный автомат home/solo/multi/lobby/play/pause/settings/help/disconnect/result. AI отсутствует (противников нет). `step` мутирует только переданную модель; seed LCG хранится в ней. `requestAnimationFrame` аккумулирует dt, фиксированный шаг 1/60, ограничение догоняющих шагов. Система обновляет действия, движение, тягу, силы, столкновения, доставку, спавн, события и результат. Рендерер преобразует состояние в трёхмерные коробки и проецирует их ортографически. GPU: один буфер, одна программа, один draw call, depth test. CPU fallback: сортировка коробок, три видимых грани. UI берёт данные из World, обновляется не чаще ~12.5 Hz. Аудио — осциллятор на событие; localStorage хранит настройки и рекорд. `Network` реализует transport adapter; `protocol` не доверяет payload. `interpolate` не изменяет авторитетную модель. Сетевой гость не симулирует физику.

## Добавление механики
Добавьте тип/настройку в world, систему/обработку в step, тесты, представление в renderer и подсказку в main. Сохраните независимость домена. Добавление типа груза требует KINDS, mass/radius, spawn и protocol. Для новой сцены выделите описание границ/терминалов в конфигурацию уровня, затем передавайте его ядру и рендеру; пока глобальные константы привязаны к Sector 07. Отделите UI и Input, если main станет существенно больше. Для нескольких уровней целесообразны SceneManager, отдельные игровые системы и data-driven компоненты. Event Bus и Command Pattern вводить при росте числа потребителей, не заранее.

## Core

- `core/platform/tool/audio` — синтез тона и закрытие AudioContext; настройка звука остаётся в main.
- `core/platform/tool/storage` — JSON persistence с fallback; ключи прогресса принадлежат приложению.
- `core/platform/tool/clipboard` — запись текста; приглашение и prompt принадлежат приложению.
- `core/input/keyboard.ts` — состояние клавиш, подписки, сброс при blur/visibilitychange и dispose. Привязки действий и политика экранов остаются в main.
- `core/dom` — поиск DOM-элементов.
- `core/network/types.ts`, `core/network/adapters/trystero` — нейтральный транспорт сырого текста, соединение, события и очистка. Игровой handshake, резервирование peer, лимиты, валидация, роли и backpressure остаются в network.ts/protocol.ts до этапа Game. Формат сообщений не менялся.

## Engine

- `engine/loop/fixedStep.ts` — аккумулятор и лимит шагов; `frameLoop.ts` — requestAnimationFrame, ограничение dt и остановка. Значение DT=1/60 остаётся в игровой конфигурации world.ts.
- `engine/physics/body.ts` — плоское физическое тело и интегрирование; `collision.ts` — расстояние, границы, импульсные столкновения без игровых типов. Массы, радиусы и правила сил остаются в World.
- `engine/interpolation/blendBody.ts` — универсальное смешивание позиций; сопоставление игровых объектов по id остаётся в World.
- `engine/renderer/renderer.ts` — WebGL и Canvas fallback, работает только с RenderScene из types.ts. `game/presentation/scene.ts` формирует команды BoxCommand для арены, игроков, грузов и терминалов. Цвета, формы, порядок геометрии и проекция сохранены.
- Камера и два графических backend пока реализованы внутри Renderer; отдельные модули вводятся при объективной необходимости. Физический движок остаётся планарным.
