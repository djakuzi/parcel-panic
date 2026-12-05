# CI/CD и публикация

Репозиторий: https://github.com/djakuzi/parcel-panic. Стабильная ветка — main, интеграционная — development. GitHub Pages уже настроен; исходный deployment run 47518088883 завершился успешно. Новая архитектурная версия ещё не опубликована.

## Workflows

| Workflow | Ответственность |
|---|---|
| Client / Verify | npm ci, format, lint, архитектура, typecheck, тесты, Vite и standalone, E2E; client-dist |
| Client / P2P | отдельный Chromium live P2P между независимыми контекстами |
| Documentation / Verify | npm ci, typecheck, Docusaurus build, site tests; documentation-preview |
| AI / Verify | Node test без npm, манифесты и ссылки skills |
| Pages / Verify and deploy | полный gate PR/main, сборка pages-preview, браузерный smoke, публикация только main |

Первые четыре workflow поддерживают workflow_call, ручной запуск и push в development с фильтрами путей. PR и push в main запускают оркестратор без фильтров путей: так все проверки доступны и при изменении только docs. Ручной запуск Pages из рабочей ветки создаёт preview, а не публикацию. Прямые workflow не дублируют автоматический запуск для PR/main.

Все jobs одного pipeline используют revision события и lockfile соответствующего приложения. CI не коммитит изменения. Runner Ubuntu 24.04, Node 22, npm cache по отдельным lockfile. Client / Verify проверяет standalone без сети (PP_STANDALONE=1); Client / P2P — PP_LIVE_P2P=1. Публичные реле и STUN могут быть недоступны; ошибка live P2P блокирует публикацию, не маскируется skip.

## Единый артефакт Pages

```text
.pages-output/
├── index.html
├── assets/
├── standalone.html
├── .nojekyll
└── docs/
    ├── index.html
    ├── assets/
    ├── client/
    └── ...
```

После четырёх успешных проверок Assemble Pages скачивает client-dist и documentation-preview того же запуска. Скрипт .github/scripts/assemble-pages.mjs проверяет входные файлы, base URL Docusaurus, поисковый индекс, отсутствие коллизий, пересечений и символических ссылок, затем формирует отдельный каталог. Прогоняет .github/tests/pages.test.mjs. Артефакт pages-preview сохраняется на 7 дней. В main также формируется официальный Pages artifact; Production browser smoke скачивает готовый pages-preview того же запуска, обслуживает его по /parcel-panic/ и проверяет игру, документацию, локальный поиск, Mermaid и автономный HTML в Chromium. Скриншоты сохраняются в pages-smoke-report. Job Deploy GitHub Pages запускается только после успешного Production browser smoke, не в PR. Права публикации ограничены deploy job. Отдельный деплой Docusaurus запрещён.

Vite base — `./`, Vue Router memory history, приглашения `#room=...`. Docusaurus base — `/parcel-panic/docs/`. Адреса: игра https://djakuzi.github.io/parcel-panic/, документация https://djakuzi.github.io/parcel-panic/docs/ после публикации.

Локальное объединение (после обеих production-сборок и build:offline клиента), из корня:

```sh
node --test .github/tests/pages.test.mjs
node .github/scripts/assemble-pages.mjs apps/client/dist apps/documentation/build .pages-output
```

Каталог output не должен существовать. Для просмотра с правильным base URL статический сервер должен обслуживать его по /parcel-panic/. Для автоматического браузерного smoke (после установки зависимостей клиента и Chromium): `node .github/scripts/smoke-pages.mjs .pages-output .pages-smoke`. Не коммитьте входные и выходные артефакты.

## Управление репозиторием

Dependabot проверяет npm каждого приложения и GitHub Actions еженедельно, целевая ветка development. CODEOWNERS указывает владельца djakuzi; принудительное ревью и branch protection требуют настройки в GitHub. PR template содержит критерии проверки и риски. Настройки защиты веток на этапе миграции не меняются.

[CI/CD в GitHub](https://github.com/djakuzi/parcel-panic/actions) · [Тестирование клиента](../../client/testing/sections/testing.md) · [Сайт документации](../../documentation/index.md)
