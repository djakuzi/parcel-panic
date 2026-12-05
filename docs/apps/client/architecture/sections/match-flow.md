# Match

Клиентский координатор сеанса в apps/client/src/match. Публичный createMatch принимает структурные порты MatchUi и MatchPreferences и callback навигации; не импортирует Pinia/Vue. SessionController только связывает порты с App.

- session — lifecycle, команды, приглашение, HUD и результат.
- authority — fixed step и подавление просроченного remote input.
- network — протокол v3, Network, room code, валидация.
- synchronization — интерполяция объектов по id без мутации снимка.
- presentation — преобразование World в RenderScene.
- runtime — FrameLoop, Renderer и управление ресурсами.
- input — физические клавиши и игровые намерения.

Game не импортирует Match. Сетевая частота, authority и лимиты сохранены. v3 синхронизирует обработку, бонусы, углы и ворота. Presentation эффекты наблюдают снимки и не изменяют World. Сессия использует браузерные API, но симуляция доступна самостоятельно.
