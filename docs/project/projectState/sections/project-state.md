# PROJECT_STATE — 2026-12-05 / 0.1.0

Исходники в https://github.com/djakuzi/parcel-panic. Игра опубликована: https://djakuzi.github.io/parcel-panic/. GitHub Actions run 47518088883 успешно завершил verify, live-p2p и deploy. Prettier, ESLint, TypeScript, 17 Vitest tests, Vite build, два основных Playwright E2E и отдельный реальный P2P E2E прошли. Lockfile и отформатированные исходники зафиксированы коммитом bc34e181. Первый запуск не поддерживал Ubuntu 26.04; runner закреплён на 24.04. Автономная сборка проверена локальным smoke и исправлена для самозакрывающегося HTML-тега и многострочного import. Прямой HTTP smoke публичного адреса из среды агента не подтверждён; сам deploy подтверждён GitHub.

Остались проверки на двух физических устройствах и разных сетях, reconnect в реальной сети, GPU и cross-browser, измерения памяти и задержек, баланс. Интерактивный туториал, remap controls и дополнительные уровни — будущие итерации. См. ROADMAP.

## Архитектурная миграция (refactor/architecture)

Созданы development и рабочая ветка от c1ce936. Перенос клиента в apps/client без изменения исходников src, тестов, скриптов и зависимостей. CI адаптирован к новым путям. Проверки после переноса: run 47522408558 успешно завершил verify и live-p2p; deploy пропущен для PR. main и опубликованная версия не изменены. На момент переноса клиента сайт документации ещё не существовал.

Этап Core: выделены platform tools, DOM, клавиатура и transport adapter, игровые правила и протокол сохранены. Добавлены 3 теста инфраструктуры. Первый CI 47523194605 остановился на Prettier; форматирование исправлено в 205d9f7. Повторный CI 47523425703 успешно завершил verify и live-p2p.

Этап Engine реализован: фиксированный шаг, кадровый цикл, универсальная физика, интерполяция и нейтральный рендерер; game/presentation строит сцену. Добавлены 4 проверки. CI 47523695580 успешно завершил verify и live-p2p.

Этап Game: выделены config, entities, world, mechanics, systems, scenes, session и network. Добавлены два теста порядка правил и авторитетного ввода. Протокол v1 и порядок симуляции сохранены. CI 47525313400 успешно завершил verify и live-p2p.

Этап App 6.1: точка входа, bootstrap, session controller, экраны, HUD, настройки, ввод и навигация выделены в app. Добавлены 2 теста. На этапе 6.1 Vue ещё не использовался. CI 47526115310 успешно завершил verify и live-p2p.
Автономная сборка дополнительно проверяет синтаксис объединённого модуля через node --check.

App 6.2: подготовлены Vue-компоненты, Pinia и memory router с сохранением #room=; зависимости разрешены изолированным CI 47526566260. Изолированный CI 47527091925 подтвердил npm ci, форматирование, lint, vue-tsc, модульные тесты, обе сборки и E2E, включая standalone; форматирование импортировано в рабочую ветку. PR CI 47527321299 подтвердил verify и live-p2p. Локальный npm registry остаётся недоступен.

Этап 7: введены публичные API Core, Engine, Game, game runtime, Vue ESLint и проверка направлений импортов/циклов. Добавлены 8 регрессионных тестов политики; изолированный CI 47528934734 и PR CI 47529100049 успешно завершились, включая live P2P.

Этап 8: документы распределены по docs/client, agents, workflow, documentation; независимый сайт Docusaurus подготовлен. Публикация сайта ещё не выполнена; изолированный CI 47530926667 подтвердил npm ci, typecheck, production build, строгую проверку ссылок, 3 теста сайта и preview artifact. Два предварительных запуска выявили отсутствующую версию prism-react-renderer и зависимость Mermaid ELK; исправлено. PR CI документации 47531172666 и клиента 47531172547 завершились успешно, включая live P2P.

Этап 9: локальный плагин parcel-panic-client, 8 специализированных skills, манифесты Claude Code/Codex, настройки приложения и независимая проверка метаданных/ссылок. Реальная установка в coding agents не проверена. AI 47531679637, документация 47531679576 и клиент 47531679588 успешно прошли CI, включая live P2P.

Этап 10: разделены независимые reusable workflows, общий Pages pipeline вызывает проверки на одном revision и объединяет client-dist и documentation-preview без перезаписи файлов. Добавлены Dependabot, CODEOWNERS, PR template и 4 теста сборщика Pages. PR CI 47532459907 успешно завершил все четыре проверки и Assemble Pages; публикация пропущена для PR. Правила защиты веток не изменены.

Этап 11: добавлен Production browser smoke фактического pages-preview на /parcel-panic/. Четыре сценария: solo с паузой и возобновлением, навигация Docusaurus и Mermaid после reload, локальный поиск с переходом на результат, автономный file:// без HTTP(S). Скриншоты сохраняются в pages-smoke-report. Deploy теперь зависит от smoke. CI 47532869058: client, docs, AI, live P2P и Assemble Pages прошли; production game smoke прошёл, но проверка ссылки «Играть» в документации остановилась на точном accessible name. Селекторы уточнены по href и тексту, сценарии теперь выполняются независимо с общей ошибкой в конце. Повторный CI 47533319454: 3/4 smoke-сценария прошли (игра, навигация/Mermaid, standalone). Поиск вернул релевантные результаты, но выбор последнего совпадения открыл раздел testing вместо networking. По исходникам search-local v0.55.3 уточнён селектор точного hitTitle документа; сохранены проверки URL и заголовка. Следующий CI должен подтвердить все четыре сценария; публикация заблокирована. Реальные устройства, разные NAT, reconnect/loss, GPU и баланс не подтверждены этим тестом.

Первая миграция опубликована: production CI 47535223039, публичный HTTP CI 47536083796 (200 game, docs, standalone и ассеты). Вторая миграция по Blind ccf2e555: независимые Engine/Game, Match, общий tooling, документы по владельцу и разделение skills. Кандидат проверяется изолированным CI; не считать опубликованным до подтверждения.

CI 47545113147 подтвердил Engine, Game, AI, Client, live P2P, обе версии Docusaurus и Assemble Pages. Production browser smoke был пропущен из-за условно пропущенных jobs, не считается пройденным. Исправлен явный gate. Актуализированы соглашения по Blind 2346d3d, генератор версий, overview, пути Claude и Dependabot. Новый CI ожидается.


## Sunny Warehouse — первая игровая итерация

Модульная версия опубликована CI 47547621487. Новый игровой срез: shape contacts, демпфированный захват, сканирование магнитов и охлаждение летучих грузов, броски, эстафета/двойной захват/помощь Q, новый светлый процедурный рендер и HUD. Протокол v2. Автоматические проверки обновлены; результаты новой версии фиксируются по CI. Не заявлять ручной плейтест или GPU-проверку без фактического запуска.


Sunny Warehouse v2: кандидат CI 47553088617 прошёл 59 тестов, main dded7a6, CI 47553274780 прошёл production smoke. Итерация v3 добавляет SAT OBB/круги, угловые импульсы, статические барьеры и ворота, помощь у ворот, yaw рендера, синхронизацию и эффекты. Новый CI требуется; ручной плейтест и GPU не подтверждены.


Rendering 3.0: общая геометрия фасок, освещение, контактные тени, композиция камеры, обновлённые роботы и станции, подсказки первого заказа. Game и P2P v3 не меняются. Новые тесты геометрии, подсказок и двух вариантов рендеринга; результаты новой версии фиксируются в CI.


Gameplay 4.0: семь видов грузов, упаковщик, питание реактора, сроки доставки, цели и звёзды. v4 wire schema. Автоматические тесты расширены; новые арены, ручной баланс и проверка визуального качества остаются открытыми.


Level Design 5.0: каталог трёх арен, конфигурации оборудования и зоны ускорения, выбор карты и P2P v5. Тестовые сценарии добавлены, статус проверок и публикации определяется CI; физический плейтест, GPU и баланс не подтверждены.


Level Design 5.1: платформа фабрики, циклические аварии оборудования с резервным питанием, индикаторы, тесты проходимости, восстановления и ограниченности симуляции. CI 47642561268 подтвердил Game, Engine и AI предыдущего коммита, Client остановился на Prettier GameHud.vue; форматирование исправлено. Новый CI и публикация требуют подтверждения. Ручной баланс не проверен.


Progression 6.0: локальный профиль v1, награды завершённых смен, восемь достижений, медали, открытие карт, экран профиля. CI 47643306227 подтвердил 6/6 headless Game; следующий CI 47643403918 остановился на цикле импортов Game в architecture:check. Тип StationKind перенесён в config/game.ts. Новый CI и публикация требуют подтверждения. Ручной баланс и межустройственная синхронизация профиля не подтверждены (синхронизация профиля не реализована).


UI/UX 2.0: тема Sector Operations, карточки выбора арен, меню карьеры, слоты экипажа, компактные игровые показатели, предупреждения, результаты. CI 47644209623 подтвердил Game, Engine и AI, но Client остановился на форматировании ProfileView.vue; компонент упрощён. Новые браузерные сценарии добавлены; результаты нового CI, визуальный аудит, GPU и баланс пока не подтверждены.


Game Polish 1: проверка линии захвата, демпфирование тяги, магнитная интеграция, broad phase, финальный проход стен, эффекты и гостевой таймаут. CI 47644725353 подтвердил Game/Engine/AI предыдущего этапа, но Client остановился на Prettier пяти Vue-компонентов; внесены исправления. Новый CI и публикация не подтверждены. Ручной баланс и визуальный аудит остаются открытыми.


Game Polish 2: единая функция выбора груза, звуки подтверждённых действий, обзорная камера, инструмент замеров кадра и артефакты визуального аудита. CI 47645505171 подтвердил Game/Engine/AI/Documentation, форматирование, lint, typecheck, 47 client unit tests и build; Playwright 8 passed, 1 failed из-за проверки option.disabled. Проверка исправлена через native property, добавлены новые тесты. Новый CI, публикация, ручной баланс, визуальный и аппаратный аудит не подтверждены.


Release Candidate 1.0: на Game Polish 2 (4071524, CI 47646137203) Game 12/12, Client 50/50, browser E2E 10 passed/1 live P2P skipped in regular job, отдельный live P2P 1 passed. Engine, AI, документация main/development, format, lint, typecheck, production/offline builds прошли. Первый FRAME_SAMPLE: WebGL, framebuffer 1280×720, DPR 1, 15.1 FPS, p95 интервала 86.3 мс, p95 CPU draw 18.7 мс, JS heap 72.2 MB. Это shared headless Chromium, не hardware GPU benchmark и не подтверждение отсутствия утечек. Production smoke обновлён под v5 и три арены; публикация нового кандидата требует полного CI. Ручной аудит баланса, визуала и двух физических устройств остаётся открытым.

RC visual review of actual client-dist-review artifact 15986272184 found home overflow at 1280×720 and tutorial overlap. Compact desktop menu and left guide implemented with layout regression; visual recheck of updated screenshots remains pending.


Performance 1.0: RC c4c13d6 (CI 47646461311) успешно прошёл полный pipeline, включая live P2P, production browser smoke и GitHub Pages deploy. fe2e2c1 (CI 47646669336) client verify прошёл 50 unit, 10 browser E2E, включая исправленный layout. Повторный baseline: WebGL 1280×720 DPR 1, 8.9 FPS, p95 frame 149.8 ms, draw 41.7 ms, JS heap 24.5 MB. Реализованы GeometryCache, VertexStream и метрики renderer. Новый CI и результаты оптимизации требуют подтверждения. Ручной GPU benchmark, визуальная повторная проверка и баланс остаются открытыми.


Performance 2.0: e87af0a (CI 47647571012) полностью зелёный, deploy успешен; 11/11 Engine, 50/50 Client, 10/10 E2E, live P2P и smoke. Warm WebGL FPS 8.3–9.6, CPU draw p95 10.5–12.2 ms, 736848 upload bytes/frame. Добавлены static VBO пола/терминалов, shader lighting, консервативный culling и переиспользование шаблона теней. Новые результаты CI и визуальное сравнение требуют подтверждения, физический GPU/баланс не проверены.


Performance 3.0: предыдущий client verify 47648845165 показал 19.8–21.2 FPS, CPU draw p95 6–9.7 ms, 306480–344160 bytes/frame и 0 повторных static uploads. Исправленный Engine be81a0d 15/15. Реализованы ShapeCache (128 записей), прямая упаковка динамической геометрии, adaptive resolution и fixed benchmark. Новые тесты/публикация, аппаратные 60 FPS и длительный memory soak требуют подтверждения.


Performance 4.0: CI 47649628621 Engine/Game/AI/documentation passed, Client blocked by formatting of two calls in performance.spec.ts. Applied exact diff. Added asynchronous optional GPU timer, indexed guest interpolation, flow counters, 7200-frame synthetic packing stress and short repeated-arena browser heap test. Actual new measurements, complete CI and deploy require confirmation. Physical-device soak, measured GPU on hardware, manual balance and reconnect remain open.


Gameplay 7.0: CI Performance 4.0 47650486639 подтвердил Engine/Game/AI/Documentation; Client остановился на форматировании одной строки soak.spec.ts, точный diff исправлен. Добавлены фиксированные специализации Duo, усиленный инженерский Q, передача энергии, ускорение станций, профильные срочные грузы трёх арен, HUD/лобби и регрессии. Solo, v5, квоты и tick order сохранены. Новый CI, физический плейтест и числовой баланс не подтверждены.


Gameplay 8.0: Gameplay 7.0 Client/Live P2P passed на dbc1441 (CI 47651045532), 53 unit, 12 E2E, live P2P отдельно; Game 17/17 на f7bd733 (CI 47651153474), Engine passed. Fixed WebGL 1280x720 Performance 4.0+Gameplay 7.0: 20.1–22.1 FPS, CPU draw p95 1.9–4.2 ms, GPU timer unsupported (null), static upload 0. Browser soak post-GC heap baseline 2259056, after sector07 4863764, factory 5768864, reactor 5853220 bytes; shape cache 96/128/128, buffer 735968. Growth is observed; no leak conclusion from three short sessions. Gameplay 8.0 extends priority routes, HUD and timed team bonus. New CI/deploy and manual playtest remain unconfirmed.


Gameplay 9.0: f7bd733 (47651153474) полностью прошёл CI, production smoke и Pages deploy. Gameplay 8.0 (9049af3, 47651617765) Engine/AI/Client/Documentation passed, Game blocked by one Prettier parenthesis diff in processing.ts, applied exact fix. Interactive controls, handoff and dispatch windows added, no v5 fields. New CI, visual and manual balance require verification.


Game Feel 10.0: prior Gameplay 9.0 run 47652051111 had one failed production-route fixture, two client formatting warnings. Corrected fixture coordinate-only assignment and exact formatting diffs. Added bounded presentation feedback, robot grip/energy/thrust visuals, equipment audio, reduced-motion handling and cargo progress HUD. No simulation or wire changes. CI, visual review and manual balance pending.


Visual Design 11.0: Game Feel 10.0 (dcb23c5, CI 47652536523) Game 25/25 and Engine/AI passed, Client blocked on two formatter diffs. Exact fixes applied. New static visual palettes, external props, distinct operator silhouette and station markings, relocated static belt geometry, previews and screenshot coverage. New CI/deploy, visual comparison and physical performance pending.


Visual Design 12.0: 17eb3cd (47653036306) Game/Engine/AI passed, Client stopped at two formatting diffs, fixed. Actual baseline f7bd733 screenshot audit (artifact 15988895855) identified cargo readability, station sameness, central notice occlusion and Canvas2D belt occlusion. New seven cargo models, station housings, separate destination markers, arena backgrounds, ground-pass belt and desktop HUD notice. Regression and screenshot coverage extended; new CI/deploy and after-image review unconfirmed.
