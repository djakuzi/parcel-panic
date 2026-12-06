# Architecture Decision Records

- ADR-001: собственный минимальный WebGL + Canvas2D fallback. Арена состоит из кубов, динамика планарная, сложные 3D-движки не нужны. Плюсы: автономная сборка и отсутствие ассетов. Минусы: нет настоящего света, вращения rigid bodies, сложных сцен.
- ADR-002: TypeScript + DOM вместо Vue. UI невелик, жёсткая интеграция с requestAnimationFrame не нужна. Vue был предпочтением, не обязательным условием. npm DNS недоступен; автономная сборка с глобальным tsc дала проверяемый результат. При росте UI можно заменить DOM view на Vue без изменения World.
- ADR-003: authoritative host, snapshots; simpler than lockstep, минимизирует расхождение физики, цена — задержка гостя и доверие к хосту.
- ADR-004: Trystero 0.27.0, Nostr, без TURN по умолчанию. Пакетная API проверена по документации, запуск не подтверждён. Резервный standalone импортирует тот же пакет с CDN только в кооперативе.
- ADR-005: отсутствие ECS/Pinia/Event Bus сейчас. World-модель и функции достаточны для 18 грузов и двух игроков. Модульная декомпозиция по мере роста.
- ADR-006: Vite основная сборка; offline build независим от npm и даёт одиночный HTML. Тестовый раннер Node проверяет те же cases, которые запустит Vitest. Не подменять фактический CI его конфигурацией.

- ADR-007: независимые приложения в apps/ по образцу Blind; клиент в apps/client со своим lockfile. Общая документация и CI остаются в корне. Без npm workspaces и без изменения игрового кода на этапе переноса.

- ADR-008: Core предоставляет платформенные инструменты, клавиатуру и нейтральный P2P transport. Выбор игровых действий, handshake и авторитетная модель остаются выше Core. Адаптер получает параметры комнаты и имя канала извне; новый SDK не требуется.

- ADR-009: независимый Engine с универсальной физикой XZ, фиксированным шагом и рендерингом списка BoxCommand. Игровая сцена строится в game/presentation. Без замены движка, изменения сетевого протокола или добавления зависимостей.

- ADR-010: Game декомпозирован на предметные типы, последовательные системы, механики, сцену, авторитетный сеанс и протокол. Состояние World и wire format v1 сохранены; порядок систем является частью поведения, не применяется ECS.

- ADR-011: App мигрируется двумя итерациями: сначала выделяются границы UI, состояния и orchestration без новых зависимостей, затем Vue/Pinia/Vue Router с обновлённым lockfile. Симуляция остаётся нереактивной. Текущие DOM ID, внешний вид и ссылки #room= сохраняются.

- ADR-012 (заменяет ADR-002 и уточняет ADR-004/005/006): Vue 3.5.22, Pinia 3.0.3 и Vue Router 4.5.1 для UI. Контроллер хранит изменяемый World вне реактивности. Используется memory history, чтобы hash приглашения #room= оставался совместим с прежним клиентом и standalone. Сборка standalone теперь требует npm ci и Vite; готовый HTML работает offline в solo. Lockfile получен через изолированный read-only CI, без коммитов из CI.

- ADR-013: публичные index.ts для Core, Engine, Game; App обращается к движку только через Game runtime. Политика импортов проверяется TypeScript AST и Vue SFC parser, включая типовые циклы. Vue lint использует eslint-plugin-vue flat/essential и запрещает v-html. Проверки выполняются в обычном CI без автоматических коммитов.

- ADR-014: независимый Docusaurus в apps/documentation, читает корневые документы без копий; структура index/rules/sections по образцу Blind. Русский язык, локальный поиск и Mermaid. Production base /parcel-panic/docs/; отдельная проверка сайта, единый Pages artifact будет настроен на этапе CI/CD.

- ADR-015: единый источник клиентских skills в .ai-core/client, локальные marketplace Claude Code/Codex по структуре Blind. Skills — инструкции, не runtime-зависимости. Проверка структуры и путей выполняется Node test без npm. Установка в конкретной версии агента остаётся отдельной ручной проверкой.

- ADR-016: четыре reusable workflows для клиентских, сетевых, документальных и AI-проверок; на PR/main один оркестратор Pages вызывает их на одном revision, получает проверенные артефакты и объединяет их. Для development независимые проверки по путям. Никаких межзапусковых артефактов, автоматических коммитов или отдельного деплоя документации. Только deploy-job получает pages: write и id-token: write. Публикация только из main, без отмены выполняющейся публикации. CODEOWNERS не включает branch protection автоматически.

- ADR-017: перед публикацией обязательный браузерный smoke уже собранного pages-preview, а не повторной сборки. Локальный сервер обслуживает production base URL, Playwright из lockfile клиента проверяет четыре сценария, внешние HTTP(S)-запросы блокируются. Отчёт содержит скриншоты, ошибки браузера и отсутствующие ассеты. Live P2P остаётся отдельным gate; smoke не подтверждает GPU, разные физические сети или реальную публикацию.

- ADR-018 (уточняет ADR-007/008/009/010/013/014/015): по Blind ccf2e555 Engine и Game — самостоятельные file: пакеты без workspaces. Game headless, Engine headless/browser, Match клиентский координатор. Корневой tooling, проверка межпакетных импортов, документация по владельцу и три AI-плагина. Поведение, протокол и физические формулы не меняются. Состояние в Game, сетевые таймауты и presentation в Match. Стабильные публичные URL сохраняются.

- ADR-019: учтён Blind/development 2346d3d. Генератор версий принадлежит клиенту, использует манифесты, ограниченные маркеры и read-only check. Обновлены overview pages, локальные пути skills и группировка Dependabot. Сохраняем полноценные проверки Parcel Panic; smoke и deploy явно проверяют успешный предшествующий gate даже при пропущенных условных jobs.

- ADR-020: Game владеет каталогом арен, World содержит только arenaId; Match использует ту же конфигурацию для визуализации и валидирует идентификатор в P2P v5. Выбор хоста авторитетен, старые версии изолированы новым appId/channel. Размер поля и базовые правила смены сохранены.

- ADR-021: положение транспортной площадки и циклы отказов определяются авторитетным временем смены и положениями роботов. Платформа перемещает тела перед solver; остановка обработки не сбрасывает прогресс. Формат P2P v5 сохраняется, так как предыдущая итерация v5 не прошла gate публикации; Match интерполирует время только для presentation.

- ADR-022: прогрессия принадлежит App domain/progression, Pinia хранит нормализованный локальный профиль pp-profile-v1. Match передаёт скалярный MatchResult через MatchPreferences.recordResult один раз за завершённую смену и проверяет доступность арены через порт canSelectArena только при локальном старте. Guest принимает выбор хоста. World, Engine и P2P v5 не содержат XP. Старый pp-best сохраняется; исторические результаты не восстанавливаются из одного числа. Профиль не защищён от ручного изменения localStorage и недоверенного хоста.

- ADR-023: подсказки используют публичное правило findGrabTarget, а звуки и метрики принадлежат Match presentation/runtime. Камера сохраняет обзор всей арены. FrameStats измеряет реальные интервалы draw и CPU-время, не simulation dt и не GPU-время. CI публикует review-артефакты независимо от успеха; проверки остаются обязательными. P2P v5, порядок тика и баланс не изменяются.

- ADR-024: Renderer кеширует геометрию по числовым параметрам на два кадра; свет/цвет не входят в ключ, точность освещения сохраняется. VertexStream и GPU storage растут по ёмкости, upload активного диапазона выполняется через bufferSubData. Общая геометрия WebGL/Canvas2D, три прохода и World/Engine границы сохраняются. CPU synthetic packing benchmark не подменяет GPU и browser FPS.

- ADR-025: RenderScene staticRanges — до двух проверяемых диапазонов неизменной геометрии, исходный порядок сохраняется. Static VBO содержит базовый цвет и нормаль, свет в vertex shader. Dynamic XY clip и backface culling консервативны, тени используют единичный шаблон. Canvas2D сохраняет CPU-путь. Метрики учитывают actual uploads и static updates, не обещают GPU FPS.

- ADR-026: optional EXT_disjoint_timer_query polls only available results with bounded pending queue; unavailable/disjoint reports null. Guest interpolation indexes immutable snapshots and avoids copies when settled; v5 cadence/authority unchanged. Network flow counters count submissions and accepted messages/code units, not wire loss. CI synthetic/short soak measures bounded resources without claiming hardware memory stability.

- ADR-027: profile Duo routes derive from arena/count/id/kind/deadline and existing work; no new wire fields, no deadline-dependent route change. Host authoritative; same revision recommended because old clients display legacy station hints. Dynamic focus is presentation-derived, no new persistent counters. Timed assisted priority bonus +120. Fixed role selection deferred pending separate compatibility design.

- ADR-028: interactive equipment derived from positions/held and shift time, with no added wire fields; use existing gateTime, assist16 and relay rewards. Timed assisted delivery bonus +80; no separate network message or additional input. Solo unchanged, same client revision recommended for semantic compatibility.
