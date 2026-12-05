# PROJECT_STATE — 2026-12-05 / 0.1.0

Исходники в https://github.com/djakuzi/parcel-panic. Игра опубликована: https://djakuzi.github.io/parcel-panic/. GitHub Actions run 47518088883 успешно завершил verify, live-p2p и deploy. Prettier, ESLint, TypeScript, 17 Vitest tests, Vite build, два основных Playwright E2E и отдельный реальный P2P E2E прошли. Lockfile и отформатированные исходники зафиксированы коммитом bc34e181. Первый запуск не поддерживал Ubuntu 26.04; runner закреплён на 24.04. Автономная сборка проверена локальным smoke и исправлена для самозакрывающегося HTML-тега и многострочного import. Прямой HTTP smoke публичного адреса из среды агента не подтверждён; сам deploy подтверждён GitHub.

Остались проверки на двух физических устройствах и разных сетях, reconnect в реальной сети, GPU и cross-browser, измерения памяти и задержек, баланс. Интерактивный туториал, remap controls и дополнительные уровни — будущие итерации. См. ROADMAP.
