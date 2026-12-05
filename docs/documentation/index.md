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

Production base URL: `/parcel-panic/docs/`. Сайт строится в `apps/documentation/build/`. Независимый workflow проверяет сборку и сохраняет preview artifact. Pages / Verify and deploy объединяет статический сайт с клиентом в единый артефакт GitHub Pages: Docusaurus в docs/, клиент в корне артефакта. PR получает pages-preview, публикация разрешена только из main после всех проверок. Публикация этого сайта ещё не выполнена. Не запускайте отдельный Pages deploy, который перезапишет игру.

См. [правила документации](../workflow/rules/documentation.md).

Изолированная проверка: [CI 47530926667](https://github.com/djakuzi/parcel-panic/actions/runs/47530926667) успешно собрала сайт и preview artifact. Статические тесты проверяют маршруты, base URL, favicon, 404 и наличие поискового индекса; эти статические проверки не подтверждают интерактивность. На этапе финального тестирования добавлен Production browser smoke, который открывает production-маршруты, проверяет навигацию, локальный поиск и Mermaid без внешних запросов. Результат нового CI ожидается.
