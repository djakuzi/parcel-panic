# Тестирование

Все команды тестирования и пути к тестам/скриптам относительны `apps/client/`. Перемещение проверено CI 47522408558, включая live P2P. Для Core добавлены три теста: жизненный цикл клавиатуры, отказоустойчивость storage и протокольно-независимый transport. CI 47523425703 подтвердил verify и live-p2p после исправления форматирования.

Подтверждено: `tsc --noEmit` (глобальный tsc); `npm run test:offline` — 17 тестов, 0 ошибок. Тесты покрывают seed, движение, dash, захват/отпускание, доставку, ошибки, взрыв, стабилизацию, магниты, совместный захват, лимиты, таймаут, интерполяцию, валидацию, длительную симуляцию и два имитированных endpoint адаптера. Node test запускает общий набор cases.mjs, тот же набор подключается к Vitest. Имитация endpoint не является WebRTC проверкой.

Python Playwright/Chromium: навигация к localhost заблокирована политикой среды; автономный HTML был загружен через set_content. WebGL недоступен, проверен CPU fallback. Действительно выполнены меню → solo rookie → движение/E/Q → Esc → неизменный таймер → resume → выход → настройка рендера и звука; pageerror отсутствуют. Скриншоты сохранены. Сценарий не проверяет победу реальным ручным прохождением, хранилище после reload или GPU. Код smoke доступен в scripts/smoke-local.py.

Первый CI run 47517865650: npm install, Prettier, ESLint, TypeScript, Vitest (17/17) и Vite прошли. Playwright install не прошёл из-за Ubuntu 26.04, закреплён runner Ubuntu 24.04. Повторный run 47518088883: два основных E2E прошли, live P2P тест в двух независимых Chromium contexts прошёл отдельным job, GitHub Pages deploy успешен. Проверка на разных физических устройствах и сетях остаётся открытой. Оба E2E являются gates публикации. Результаты повторного CI: https://github.com/djakuzi/parcel-panic/actions. Live P2P локально: `PP_LIVE_P2P=1 npm run test:e2e -- -g 'two real'`. Для Windows используйте PowerShell `$env:PP_LIVE_P2P='1'`. Проверьте две машины с разными сетями, задержку 150/300ms, loss, закрытие вкладки, короткий reconnect, отказ TURN. Проведите 10 последовательных смен с DevTools Memory и Performance; не должно быть устойчивого роста retained buffers. GPU-производительность целевая 60fps, пока не измерена.

Engine: добавлены 4 теста — аккумулятор и лимит шагов, физические тела, интерполяция без мутации и детерминированная геометрия сцены. CI 47523695580 успешно завершил verify и live-p2p.

Game: добавлены два теста — устаревший ввод не повторяет действия и достижение квоты на последнем тике имеет прежний приоритет. CI 47525313400 успешно завершил verify и live-p2p.

App 6.1: добавлены тесты маршрутизации и стабильных идентификаторов меню. Старые E2E и offline build сохранены; CI 47526115310 успешно завершил verify и live-p2p.
Автономная сборка проверяет синтаксис сгенерированного модуля (node --input-type=module --check), включая конфликты идентификаторов.

App 6.2: старые DOM-тесты заменены проверками invite URL, HUD projection и нормализации настроек; добавлены E2E standalone без сети и переходов из паузы в настройки/инструктаж. Vue SFC проверяет vue-tsc; Prettier проверяет формат. Node test использует tsconfig.tests.json. Изолированный CI 47527091925 завершился успешно, включая E2E standalone. PR CI 47527321299 подтвердил verify и live-p2p.

Запуск автономного E2E: после npm run build и npm run build:offline выполнить PP_STANDALONE=1 npm run test:e2e. В PowerShell используйте `$env:PP_STANDALONE='1'`.

Архитектура: `npm run architecture:check` анализирует граф исходников, `npm run test:architecture` запускает восемь регрессионных проверок, включённых в npm test. Проверки также входят в PR CI через lint и test. Vue SFC проверяются ESLint, vue-tsc и Prettier.

Документация: независимое приложение apps/documentation. Изолированный CI 47530926667 успешно выполнил npm ci, npm run typecheck, npm run build и три статических теста npm run test:site. Сборка отклоняет битые ссылки. Проверка UI в браузере отдельно не выполнялась.

AI-инфраструктура: из корня `node --test .ai-core/tests/skills.test.mjs` (без npm ci). Проверяются манифесты, версии, каталоги, frontmatter, наличие путей и связей skills. Установка и фактический вызов skills в Claude Code/Codex не проверяются этим тестом.

Сборка Pages: из корня `node --test .github/tests/pages.test.mjs`. Четыре проверки: сохранение обоих сайтов и ассетов, отсутствующие файлы/неверный base URL, коллизии/существующий output, пересекающиеся каталоги/символические ссылки. В Pages pipeline также выполняется сборка из фактических артефактов клиента и документации. CI 47532459907 подтвердил сборку и четыре теста сборщика. Добавлен браузерный smoke объединённой сборки.

## Production browser smoke

Запуск из корня после npm ci в apps/client, установки Chromium и сборки .pages-output:

```sh
node .github/scripts/smoke-pages.mjs .pages-output .pages-smoke
```

Скрипт обслуживает только /parcel-panic/ на случайном локальном порту. Проверяет реальный pages-preview: solo, таймер, паузу, возобновление; переходы документации и Mermaid после reload; поиск P2P protocol v5 с переходом на страницу; standalone file:// при блокировке HTTP(S). Контролирует pageerror, локальные HTTP-ошибки и неожиданные внешние запросы. Каждый сценарий использует отдельный контекст Chromium 1440×900; сохраняются скриншоты, в том числе при падении. Job Production browser smoke — обязательный gate перед deploy. CI этого этапа ожидается. Это не заменяет ручной визуальный аудит, аппаратный GPU и проверки на разных устройствах/сетях.


Rendering 3.0: тесты meshBox/shadowMesh и контекстной подсказки, E2E меню/матча с сохранением screenshot и отдельный принудительный Canvas2D с проверкой непустого изображения. Chromium не доказывает аппаратную производительность и эстетическое качество.

Progression 6.0: cases.mjs проверяет формулу XP, разблокировку, рекорды, одноразовое сообщение о достижении, проигрыш без доставок, нормализацию повреждённого сохранения и round-trip JSON. Playwright проверяет профиль, недоступные и открытые карты, сохранение legacy pp-best и профиль после reload; live P2P использует профиль хоста с открытым Reactor Complex и нового гостя. Результаты CI должны быть подтверждены отдельно.


UI/UX 2.0: ui.spec.ts проверяет состояния карточек арен, клавиатурный выбор, синхронизацию с select, reduced motion, HUD, pause/resume и сохраняет пять скриншотов в desktop 1024×768. Live P2P проверяет два слота экипажа. Скриншоты служат материалом для последующего визуального аудита, не считаются подтверждением качества до просмотра.


## Game Polish 2 — измерение кадра

`performance.spec.ts` запускает desktop Chromium 1280×720, начинает Solo и проверяет получение фактической выборки кадра. `FrameStats` использует интервалы между вызовами draw, а не ограниченный simulation dt; окно не короче 1000 мс, скрытые вкладки и разрывы более 5 с сбрасывают выборку. Атрибуты canvas: data-fps, data-frame-p95, data-draw-p95. p95 измеряется в мс; draw включает интерполяцию, подготовку сцены и CPU-вызов Renderer.draw, не GPU elapsed. JSON содержит renderer, размер буфера, DPR и приблизительный usedJSHeapSize (если браузер предоставляет). Результат выводится в лог FRAME_SAMPLE и сохраняется в test-results как frame-metrics.json. CI сохраняет test-results как артефакт client-dist-review и при успехе. Нет жёсткого порога FPS для shared CI. Один замер heap не доказывает отсутствие утечек.

Ручной release gate: на всех трёх аренах провести минимум по три Solo и три Duo смены (сначала Normal), отметить победы, время выполнения, ошибки доставки, число передач и совместных грузов. Сравнить захват возле ворот, рывок с грузом, аварии и питание. На двух физических устройствах проверить закрытие/возврат вкладки, reconnect, RTT и потерю пакетов. Для графики сравнить 1280×720 и 1920×1080 при одинаковом quality, WebGL и Canvas2D, собрать FPS/p95 и heap до/после десяти смен. Визуально проверить читаемость HUD и кадр, скриншоты меню/лобби/паузы/результата. До этих измерений не менять квоты и не заявлять 60 FPS или отсутствие утечек.


## Release Candidate 1.0 — критерии приёмки

Production smoke проверяет текущую подсказку захвата, поиск документации протокола v5, новый профиль и старт каждой из трёх арен через карточки с fixture XP (не проверка заработка XP). Снимки profile/sector07/factory/reactor сохраняются в pages-smoke-report. Не считать снимок визуальным аудитом до просмотра.

Ручной протокол (на каждый прогон): revision, арена, сложность, Solo/Duo, seed если доступен, победа, время, доставлено/квота, очки, целостность, срочные/сложные/командные грузы, дефекты управления, backend, разрешение, quality, FPS/p95, heap до/после, RTT, тип сети. Отдельно записать шаги воспроизведения каждой ошибки. Не менять баланс только по синтетическим тестам. Физические устройства и разные сети обязательны для межустройственной приёмки.

Базовая линия (CI 47646137203, revision 4071524, Ubuntu 24.04 Chromium headless): FRAME_SAMPLE backend=webgl, framebuffer=1280×720, DPR=1, FPS=15.1, frame p95=86.3 ms, CPU draw p95=18.7 ms, heapBytes=72200000. Один интервал наблюдения, без гарантии аппаратного GPU. Клиент 50/50, regular E2E 10 passed + 1 skipped (live), live P2P 1 passed отдельно. Снимки и JSON доступны в артефакте client-dist-review указанного запуска. Использовать эту линию как сигнал для профилирования, не как доказательство стабильной частоты или утечек.


Performance 1.0: повторный baseline на fe2e2c1 (CI 47646669336) WebGL 1280×720 DPR 1: 8.9 FPS, frame p95 149.8 ms, draw p95 41.7 ms, heapBytes 24500000. Предыдущий baseline 15.1 FPS демонстрирует разброс shared runner. Новый E2E фиксирует quality=1.5, 1280×720 и три последовательных окна (не короче секунды), сохраняет массив JSON с hits/misses кеша, vertices, drawCalls, uploadBytes, bufferBytes, backend, DPR и heap. Проверяются ненулевой FPS, преобладание hits, три WebGL draw calls и точный активный размер upload. CPU_PACK_SAMPLE даёт сравнение двух CPU-путей в одном процессе. Не выводить аппаратные 60 FPS из CI, heap snapshot не является проверкой утечек.


Performance 1.0 (e87af0a, CI 47647571012) прошёл весь pipeline и опубликован. Три FRAME_SAMPLE: FPS 9.6/8.3/8.9, frame p95 148.2/157.3/167.3 ms, draw p95 10.5/12.2/11.5 ms, 26316 vertices, 736848 upload bytes, 322 hits/97 misses, 1048576 buffer bytes, WebGL 1280×720 DPR1, heapBytes 27600000. CPU_PACK_SAMPLE: referenceP95 6.689 ms, cachedP95 1.281 ms. Это CPU-ускорение, не стабильные 60 FPS. Performance 2.0 добавляет staticVertices/staticUploadBytes/culledVertices/culledBoxes; warm sample требует staticUploadBytes=0, uploadBytes=(vertices-staticVertices)*40, draw calls 3–7, backfaces culled>0. Сравнение новой частоты требует CI, аппаратный GPU отдельно.


Performance 2.0 (be26c17, CI 47648845165, client verify) три WebGL sample: FPS 20.2/21.2/19.8, frame p95 55.9/62.7/67.7 ms, draw p95 6.0/9.7/7.7 ms, vertices 12954/13896/13896, upload 306480/344160/344160 bytes, static vertices 5292, static upload 0, draw calls 4, heapBytes 29400000. Engine исправленного be81a0d: 15/15. Разные shared CI runner не являются контролируемым аппаратным сравнением. Performance 3.0: fixed-quality benchmark явно задаёт adaptive=false, публикует shape hits/misses/count и scale=1. Отдельный controlled E2E с искусственной задержкой проверяет уменьшение framebuffer и неизменность CSS. Long-run hardware soak остаётся открытым; bounded shape cache не является доказательством отсутствия утечек.


Performance 4.0: prior Performance 3.0 revision 5a71170 Engine/Game passed, client blocked only at Prettier (two localStorage.setItem calls in performance.spec.ts); exact CI diff applied. FRAME_SAMPLE adds gpuSupported/gpuMs/gpuSamples/gpuPending. GpuTimer mock validates bounded pending queries, disjoint reset and absent extension. SnapshotInterpolator regression checks reordered parcels and authoritative fields. Simulated network test verifies submissions/accepted packets, serialized code units and backpressure; live P2P checks canvas flow counters. Browser soak.spec.ts starts each arena, waits at least two frame windows, exits and collects JS heap via CDP GC; BROWSER_SOAK and JSON artifact report baseline and per-arena post-GC heap, FPS and resource counters. Bounds checked: shapeCount <=128, gpuPending <=4, no stale frame sample after leaving. Three short sessions are not a long physical-device soak, GC heap does not include all GPU/browser memory. Full release gate and new measurements pending.


Game Feel 10.0: regressions cover action transitions, unsuccessful Q without energy expenditure, stage and damage effects, mixed delivery color, reduced motion, 108-box bound and reset; equipment/dispatch/impact sounds and held cargo HUD. Desktop E2E captures 1280×720 game-feel-hud-720p.png and checks guide/energy separation. Visual review and audio listening on physical devices still required. Gameplay 9.0 CI 47652051111 reported one failing route fixture (Object.assign copied station kind into cargo) plus two exact formatting diffs; fixture now copies x/z only and diffs applied. New run must confirm fixes.


Visual Design 11.0: unit regression checks distinct palettes, exterior decoration bounds, static ranges across time and no World mutation. Soak captures each arena at 1280×720 after measurement; opt-in live P2P captures both roles. Existing Canvas2D fallback and WebGL checks remain. Previous Game Feel 10.0 CI 47652536523: Game 25/25, Engine passed, Client stopped on two exact Prettier diffs in effects.ts and feedback.ts; fixed in this revision. New CI and screenshot review are pending.


Visual Design 12.0: inspected actual f7bd733 review artifact 15988895855: similar cargo silhouettes, generic station pads, central notice occludes rear row, Canvas2D belt covers foreground objects. Visual Design 11.0 (17eb3cd, 47653036306) Engine/Game/AI passed; Client blocked by two exact Prettier diffs (arenaVisuals.ts and scene.ts), corrected here. New regressions check seven unique silhouettes, part budget, original footprint tolerance, independent target label, background and conveyor ground range. E2E 1280×720 screenshots, Canvas2D pixel color and desktop notice/guide separation. Existing actual screenshots are baseline only; new CI and visual acceptance pending.
