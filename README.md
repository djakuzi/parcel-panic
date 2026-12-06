# PARCEL PANIC / Sector 07

![Parcel Panic](./apps/documentation/static/img/favicon.svg)

**Браузерная 3D-аркада о сортировке аномальных грузов.**

Web · Desktop browser · Solo / P2P co-op

Vue 3 · TypeScript · Vite · WebGL · WebRTC

[Играть](https://djakuzi.github.io/parcel-panic/) · [Документация](https://djakuzi.github.io/parcel-panic/docs/) · [Development](https://djakuzi.github.io/parcel-panic/docs/development/) · [Разработка](./CONTRIBUTING.md) · [История изменений](./CHANGELOG.md)

## О проекте

Sunny Warehouse: два робота, конвейер, три терминала, сканер, охладитель и ворота с нажимной площадкой. За 120 секунд обработайте и отправьте аномальные грузы. Бросайте и передавайте их напарнику, переносите тяжёлые грузы вдвоём, помогайте охлаждением и открывайте друг другу проход. Solo или два оператора через WebRTC без собственного игрового сервера.

[Механики и правила](./docs/game/index.md).

Rendering 3.0: модели с фасками, мягкие контактные тени, плавная композиция и подсказки первого заказа.

Level Design 5.0: три арены, выбор в solo и у хоста, конвейерные и гравитационные зоны, подвижная платформа, временные сбои станций с резервным питанием, P2P v5.

Gameplay 4.0: семь видов грузов, срочные доставки, многоэтапный реактор, упаковка, совместное питание оборудования и три звезды за цели смены.

Progression 6.0: локальная карьера, опыт, уровни, открытие арен, восемь достижений, медали и персональная статистика. В кооперативе награда начисляется обоим операторам.

UI/UX 2.0: индустриальная тема Sector Operations, карточки секторов, панель карьеры, слоты экипажа, компактный HUD и карточки результатов. Поддержка клавиатуры и reduced motion сохранена.

Game Polish: защита захвата через стены, демпфирование удержания, стабильное магнитное притяжение, отсечение далёких коллизий, исправление частиц доставки и обработки сетевого таймаута.

Game Polish 2: единый выбор доступного груза для захвата и подсказок, звуки действий, обзорная камера с запасом кадра, браузерный замер FPS/p95 и артефакты визуального аудита.

Performance 1.0: двухкадровый кеш геометрии, независимое освещение, переиспользуемые CPU/GPU-буферы и измерение hits/misses, draw calls и upload bytes. Визуальный контракт и физика сохранены.

Performance 2.0: статические VBO пола и терминалов, освещение в вершинном шейдере, backface/orthographic culling и переиспользуемый шаблон мягких теней. Метрики отделяют статические и динамические загрузки.

Performance 3.0: ограниченный кеш локальных форм, адаптивное разрешение с гистерезисом (отключаемое в настройках), фиксированный режим замеров. HUD и физика не меняются.

Performance 4.0: опциональный GPU timer, индекс гостевых снимков, P2P flow counters и проверка ограничений ресурсов на синтетической нагрузке и повторных сменах.

Gameplay 7.0: специализация логиста и инженера в Duo, заряд напарника, ускоренное охлаждение и питание станций, профильные срочные контракты арен.

Gameplay 8.0: последовательные маршруты профильных Duo-заказов, подсказка этапов и цели, дополнительная награда за срочную командную доставку.

Gameplay 9.0: управление потоками арены, синхронизация оборудования, безопасная площадка передачи и окна командной отгрузки.

Game Feel 10.0: визуальные импульсы взаимодействий, обратная связь повреждений и обработки, звуки оборудования, прогресс груза и reduced motion.

Visual Design 11.0: индивидуальные материалы арен, процедурные декорации, отличимые роботы и маркировка станций, статическая геометрия конвейера.

Visual Design 12.0: отдельные силуэты семи классов грузов и маркировка адреса, корпуса станций, фон арен и исправление порядка отрисовки конвейера.

## Архитектура

```mermaid
flowchart LR
  App[App / Vue] --> Match[Match / Session]
  Match --> Core[Core / Platform]
  Match --> Game[Game / Simulation]
  Match --> Browser[Engine / Browser]
  Game --> Engine[Engine / Headless]
```

| Каталог | Назначение |
|---|---|
| apps/client | App, Core, Match и Config |
| apps/documentation | Самостоятельный Docusaurus |
| engine | Физика, время и рендеринг |
| game | Headless симуляция и правила |
| docs | Документация по владельцам |
| .ai-core | Skills Client, Game и Engine |

## Быстрый старт

```sh
git clone --branch development https://github.com/djakuzi/parcel-panic.git
cd parcel-panic
npm ci
cd apps/client
npm ci
npm run doctor
npm run dev
```

[Требования и установка](./docs/apps/client/projectSetup/index.md) · [Стек](./docs/apps/client/architecture/sections/stack.md).

WASD/стрелки — движение, E — захват, Q — бросок лёгкого груза или охлаждающий импульс, Space — рывок, Esc — пауза. Для P2P используйте HTTPS или localhost. Автономный HTML генерируется через npm run build:offline.

## Документация

### Приложения и модули

- [Client](./docs/apps/client/index.md) — интерфейс, Match, Core, ввод и запуск.
- [Documentation](./docs/apps/documentation/index.md) — навигация, поиск, чтение и публикация.
- [Engine](./docs/engine/index.md) — физика, время и рендеринг.
- [Game](./docs/game/index.md) — правила и симуляция.

### Разработка

- [Общие правила кода](./docs/project/code/index.md).
- [Процесс работы](./docs/project/workflow/index.md).
- [AI-агенты](./docs/project/agents/index.md).
- [Состояние проекта](./docs/project/projectState/index.md).

## Проверки

Из корня: npm run verify:engine, npm run verify:game, npm run verify:client, npm run verify. Для Chromium E2E установите браузер через npx playwright install chromium в apps/client. Все gates публикации описаны в [CI/CD](./docs/project/workflow/sections/deployment.md). [GitHub Actions](https://github.com/djakuzi/parcel-panic/actions).

Лицензия должна быть выбрана владельцем.
