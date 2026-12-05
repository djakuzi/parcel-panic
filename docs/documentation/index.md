# Сайт документации

Независимое приложение `apps/documentation` на Docusaurus. Источники: `docs/**/*.md`, README, CONTRIBUTING, CHANGELOG и три AGENTS.md. Файлы читаются непосредственно из репозитория.

## Запуск

```sh
cd apps/documentation
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
npm run test:site
```

Node.js 22.12+. Preview обслуживает production-сборку, включая локальный поиск. Docusaurus использует русский язык, переключение светлой/тёмной темы, Mermaid и относительные ссылки. Конфигурация находится в `docusaurus.config.ts`, боковая навигация — в `sidebars.ts`, оформление — в `src/css/custom.css`.

## Публикация

Production base URL: `/parcel-panic/docs/`. Сайт строится в `apps/documentation/build/`. Независимый workflow проверяет сборку и сохраняет preview artifact. На этапе CI/CD статический сайт будет объединён с клиентом в один артефакт GitHub Pages. Публикация этого сайта ещё не выполнена. Не запускайте отдельный Pages deploy, который перезапишет игру.

См. [правила документации](../workflow/rules/documentation.md).
