# App

Vue SFC, Pinia, memory router, views/layouts/overlays, features, domain и shared. SessionController — тонкий адаптер Pinia и навигации к createMatch. App не владеет World/Network/Renderer; SessionActions и скалярные DTO — публичная граница. #room= остаётся приглашением. Features не импортируют соседние features, view, overlay или provider.
