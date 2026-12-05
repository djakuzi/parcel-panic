# CI/CD и публикация

Один Pages / Verify and deploy для PR, main и development. Engine/Game/AI проверяются на revision события; стабильный клиент и live P2P на точном main SHA (при PR — кандидат), при отличающемся development дополнительно проверяется его клиент и P2P. Две сборки Docusaurus: main и development, каждая из своего SHA. При PR обе из кандидата. Root tooling и приложения устанавливаются через npm ci, независимые lockfiles. Workflows reusable, публикация только после всех gates и production browser smoke. Только deploy job получает pages/id-token write. Публикации сериализуются.

| Маршрут | Источник |
|---|---|
| /parcel-panic/ | main client |
| /parcel-panic/standalone.html | main offline build |
| /parcel-panic/docs/ | main docs |
| /parcel-panic/docs/development/ | development docs |

Сборщик проверяет base URL, collision, symlinks и наличие файлов, сохраняет отдельные ассеты. Не публиковать docs отдельно. Preview и screenshots доступны в артефактах. См. [CI](https://github.com/djakuzi/parcel-panic/actions).
