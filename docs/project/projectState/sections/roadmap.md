# Roadmap

P0 — выпуск опубликован, CI и P2P E2E прошли. Проверить на двух физических ПК в разных сетях, GPU и cross-browser. Проверить баги переподключения и таймера в фоновой вкладке. P1 — баланс через игровые сессии, измерение 60fps и heap, цветовые символы адресов, настройка клавиш, интерактивный туториал. P2 — три арены с data-driven конфигурацией, конвейерными и гравитационными зонами реализованы; подвижная площадка и временные аварии станций реализованы. Progression 6.0 добавляет локальные медали, опыт, открытие арен и достижения. Остаются ручной баланс, больше событий, UI/UX 2.0 и Game Polish. P3 — декомпозиция main, системы эффектов, GPU instancing при необходимости, client prediction при подтверждённой проблеме задержки. Каждый этап требует теста и обновления документации.

UI/UX 2.0: реализованы тема, выбор арен, меню/лобби, HUD и результат. Следующий этап — Game Polish: ручной баланс, визуальный аудит, доступность, производительность, физика и реальные P2P сессии. Публикация зависит от успешного CI.

Game Polish 1: стабилизация захвата, магнитов, границ, эффектов и сетевых таймаутов реализована. Следующий gate — полный зелёный CI, визуальный и ручной Solo/Duo аудит, измерение производительности; полноценный CCD, remap, prediction и расширенный туториал не входят в этот срез.

Game Polish 2: согласованные подсказки захвата, обзорная камера, звуки действий, измерение FPS/p95 и артефакты CI. Далее release gate: успешный полный CI, фактические показатели на целевом GPU, ручные Solo/Duo сессии, реальные P2P сети, проверка памяти и визуальная доводка. Не внедрять полный CCD или prediction без воспроизводимой проблемы и измерений.


Release Candidate 1.0: исправить актуальность production smoke, проверить все арены и профиль в собранном Pages, зафиксировать фактические CI и метрики. Выпуск считается технически готовым только при успешном Pages gate. Ручной игровой баланс, визуальный аудит и тест двух физических устройств — отдельные незакрытые критерии качества.


Performance 1.0: RC опубликован; реализовано кеширование геометрии, переиспользование CPU/GPU-буферов, сравнительный CPU benchmark и три браузерные выборки. Далее по данным — повторяемый WebGL/Canvas2D профиль на реальном GPU, затем при необходимости static VBO/instancing, culling или оптимизация теней. Не менять визуальный контракт без сравнения кадров. Физические Solo/Duo и memory soak остаются критериями качества.


Performance 2.0: static VBO, shader lighting, backface/orthographic culling и shadow template. Следующий gate — измерение warm uploads, WebGL FPS и визуальное сравнение на всех аренах; затем аппаратный GPU, memory soak и ручная игра. Не вводить instancing/LOD или новые зависимости без измеренного узкого места.


Performance 3.0: bounded local mesh templates, adaptive framebuffer (отключаемый), fixed и controlled browser tests. Далее — фактический сравнимый FPS, визуальный аудит уменьшенного разрешения, memory soak на физических устройствах, затем по профилю решение об instancing. Не заявлять 60 FPS из shared runner.


Performance 4.0: optional GPU timing, guest snapshot index, v5 flow metrics, synthetic stress and short browser heap test. Next gate: complete green CI, review actual measurements, physical-device playtest/soak, network jitter/reconnect, and compare WebGL/Canvas2D visuals. Avoid additional renderer changes until measurements identify a reproducible bottleneck.


Gameplay 7.0: асимметричные роли и профильные срочные контракты. Далее зелёный CI, playtest трёх арен на Solo/Duo, баланс коэффициентов, затем отдельные производственные цепочки и командные задачи по результатам игры. Не расширять v5 без отдельного решения.


Gameplay 8.0: deterministic production chains with dynamic order focus and timed team bonus, no new wire fields. Next: actual CI results, playtest and balance, visual verification of route HUD, then interactive handoff stations/crew role selection only with explicit design and compatibility decision. Physical GPU and memory soak remain open.


Gameplay 9.0: arena control pads, dual synchronization, handoff braking and timed dispatch windows. Next: verify new CI and playtest; prioritize responsive interaction/visual audit and balance before more mechanics. Free role selection deferred because old v5 clients infer fixed roles.


Game Feel 10.0: visual/action feedback and compact HUD, reduced motion and regression coverage. Next prioritize stabilization, actual screenshots, manual Solo/Duo balance and reconnect tests before new mechanics. Real hardware FPS, memory and sound review remain open.


Visual Design 11.0: material themes and procedural silhouettes, static props, visual regression captures. Next: stabilize CI and review actual frames on all arenas; manual Solo/Duo balance, physical GPU, reconnect and memory soak before new mechanics.


Visual Design 12.0: audited last published screenshots and addressed cargo readability, station housings, belt painter order and notice placement. Next: complete green CI and actual screenshot comparison across arenas/backends before more features; manual balance, physical GPU and reconnect remain open.
