# App

Vue SFC, Pinia, memory router, views/layouts/overlays, features, domain и shared. SessionController — тонкий адаптер Pinia и навигации к createMatch. App не владеет World/Network/Renderer; SessionActions и скалярные DTO — публичная граница. #room= остаётся приглашением. Features не импортируют соседние features, view, overlay или provider.

Progression: domain/progression/profile.ts — чистые функции нормализации, расчёта опыта, рекордов и достижений. Store preferences хранит локальный профиль v1, уровень и последнее вознаграждение; Match передаёт итог смены через структурный порт и не импортирует App. View profile отображает статистику, ArenaSelect использует правила доступа, ResultView показывает награду. Маршрут memory router /profile не влияет на hash приглашения.
