# Дизайн-система — Sunny Warehouse

Светлая игровая аркада: кремовые панели и фон склада, голубое окружение, оранжевый P1, бирюзовый P2, фиолетовый терминал C. Округлённые панели, контрастные кнопки, мягкие тени UI; кооператив — основная кнопка. HUD показывает заказы, таймер, очки/комбо, целостность, заряд, состояние партнёра, текущий груз и число необработанных. Подсказки Q/E контекстные; станции имеют разную форму и цвет, грузы — полосы готовности и маркеры адреса. Процедурные роботы с лицом, антеннами и анимацией, конвейер с движущимися элементами. Сохранены keyboard focus и reduced-motion для UI. Renderer пока использует коробки, фиксированную камеру и Canvas2D fallback, без реальных теней. Рендер-эффекты не изменяют World. Реальный GPU и эргономика требуют отдельной проверки.


Итерация ворот: в HUD отображается открытие и остаток времени, на площадке и стойках ворот зелёный/оранжевый сигнал. Поворачиваются роботы и контейнеры, добавлены короткие частицы на исчезновение контейнера и двухтональный звук доставки. Эффекты вычисляются на клиенте.


Rendering 3.0: корпуса роботов и контейнеров с фасками, панели лица и боковые детали, более выразительные станции, радиальные контактные тени, плавная композиция меню/матча. В новичке подсказка первого заказа зависит от захвата, готовности груза и доставки; ближайший доступный контейнер выделен четырьмя уголками. Не отдельный обучающий уровень. Поворот камеры и физика неизменны.


Gameplay 4.0: панель целей смены, ближайший срочный заказ, золотой маяк над грузом, отдельные силуэты реактора и хрупкого контейнера, оранжевый упаковщик, фиолетовая площадка питания и звёзды результата. Цвет не единственный индикатор: типы различаются деталями, форма станции и текстовые подсказки сохраняются.

Progression 6.0: экран профиля с полосой XP, статистикой, медалями и рекордами арен, восемью достижениями. Заблокированные карты видимы в селекторе с требуемым уровнем. Экран результата показывает XP, текущий уровень, новые арены и достижения. Сохранены DOM ID основных действий и скроллируемые панели.


## UI/UX 2.0 — Sector Operations

Интерфейс использует тёмно-синие панели, тёплые оранжевые действия, бирюзовые индикаторы и красно-коралловые предупреждения. Canvas сохраняет светлую палитру. Дополнительная тема находится в arcade.css; Vue компоненты используют прежние DTO и SessionActions. Главное меню показывает ранг и XP, выбор сектора — условные CSS-превью, описание механики, доступность и выбранную карту. Native select оставлен как быстрый альтернативный способ выбора. Лобби отображает два слота и состояние подключения, селектор сложности показывает квоту для двух игроков. HUD выделяет таймер в последнюю минуту и целостность до 35%, показывает энергию в процентах и аварии текстом. Экран результата содержит три основных метрики, звёзды и XP. Переход панели использует transform/opacity, отключается при prefers-reduced-motion. Новая тема не является подтверждением мобильного управления или аппаратной производительности. Требуется визуальный аудит на desktop и проверка CI.


Game Polish 2: игровая ортографическая камера использует zoom 0.94 вместо 1 с прежним центром; меню сохраняет композицию с offsetX 0.25. Без тряски, зависимого от игрока зума и изменения симуляции. Подсветка доступного груза и текст HUD используют одну функцию Game. Звуковые сигналы захвата, отпускания, рывка, обработки и отключения станции формируются по изменениям снимков; настройка sound отключает все сигналы. Быстрые переходы между снимками могут не отображаться отдельным звуком. Это не заменяет ручную проверку композиции и слышимости.


RC visual review: screenshots from CI 47646137203 were inspected. At 1280×720 the home panel clipped lower actions and required scrolling; contextual rookie instructions overlapped the arena on desktop. Compact home spacing now applies for desktop heights ≤780 px. Rookie guide moves to the left on widths ≥1001 px; player ID is separated from energy. E2E asserts no scroll overflow at 720p and left guide placement. New screenshots still require review.


Performance 3.0: настройка «Адаптивное разрешение» включена по умолчанию, сохраняется локально; её можно выключить для фиксированного масштаба. При двух медленных секундных окнах (<48 FPS или frame p95 >28 мс) scale понижается по ступеням 1/0.85/0.7/0.6. После пяти быстрых окон (≥58 FPS, p95 ≤20 мс) повышается на ступень. После изменения масштаба окно измерения начинается заново. UI и HUD не масштабируются, симуляция не меняется. Пауза/скрытая вкладка не обучают контроллер; меню возвращает полный масштаб. Настройка quality ограничивает максимальный DPR.


Gameplay 7.0: Duo lobby показывает логиста (01/host) и инженера (02/guest); HUD показывает специализацию, приоритет груза, питание или возможность передачи энергии. Solo не показывает эти строки. Help объясняет роли и профильные срочные контракты. Роли не являются отдельной настройкой и не меняют формат приглашения.


Gameplay 8.0: order-board добавляет production-chain только при наличии профильного груза, ID/готовые этапы/оставшиеся станции и терминал; белые углы отмечают цель на арене. Приоритет у удерживаемого локальным оператором груза, иначе ближайший живой срок, иначе просроченный. Held status и звуки используют общий маршрут Game. Новые маркеры не влияют на коллизии. Визуальная проверка длинного маршрута на 720p остаётся необходимой.


Gameplay 9.0: оранжевый пульт становится зелёным при активации, конвейерные полосы меняют направление, подавленная гравитационная зона сереет и перестаёт двигаться. Бирюзовая площадка передачи с белой маркировкой зеленеет при наличии груза. Синхронизация выделяет оба пульта зелёными лампами. Во время окна отгрузки терминалы показывают оранжевый маяк, HUD — таймер и +80. Solo не показывает новые пульты и подсказки. Визуальная приёмка остаётся открытой.


Game Feel 10.0: grasping robots extend their manipulators and change their status lamp; energy below 20 shows a red lamp and highlighted HUD value. Thrust traces follow velocity. Action pulses, completion bursts and fragile-damage particles use observed snapshot transitions, not collision callbacks. Mixed removal outcomes receive a neutral color. Up to 12 bursts, lifetime 0.65 seconds, at most 108 effect boxes. Reduced-motion freezes decorative scene time and suppresses transient bursts; physics/platform movement remains authoritative. Paused/inactive views suppress bursts. Held cargo processing shows percentage and progress bar; compact desktop guide moves above energy. Distinct audio cues for equipment, dispatch opening and damage; all respect sound setting. No changes to scoring, collision solver, inputs or v5.


Visual Design 11.0: each arena has a presentation-only material palette in arenaVisuals.ts. Sunny Warehouse uses sand/amber, Conveyor Factory uses steel/industrial yellow, Reactor Complex uses graphite/lavender. Low rear perimeter equipment remains outside playable bounds; up to 18 extra static boxes. The engineer has twin antennae, logistics a single beacon. Station markings differentiate scanner, cooling and packing; station deck size follows diameter (the actual processing zone is circular). Entrance belt housing and rollers are static VBO commands, moving markers remain dynamic. No physics or network change. Arena previews reuse the deck palettes; screenshots and hardware review remain necessary.


Visual Design 12.0: cargoVisuals.ts separates class silhouette/material and destination belt/top tally. Seven cargo shapes with fixed part budget; all use original gameplay footprints, no collider changes. Progress and express marks sit above the highest model part rather than intersecting special ornaments. Low station housings distinguish scanner, cooling and packer; active display additionally checks speed <=2.5 as processing does. Entrance conveyor body/rollers and animated marks are in the ground pass so Canvas2D painter does not paint the belt over foreground robots and cargo. Arena-specific background is a generic optional RenderScene color on both backends. Existing light/depth/shadow formulas and camera retained; desktop notice moved to left above tutorial. Visual comparison after CI remains required.
