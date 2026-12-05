# Границы слоёв и публичные API

| Источник | Разрешённые зависимости |
|---|---|
| main | app/setup/bootstrap |
| App | App, Core, Config, публичный Match (provider и типы) |
| Match | Match, Core, Config, публичный Game и Engine |
| Core | Core, Config |
| Config | Config |
| Game | Game, headless Engine |
| Engine | Engine; headless не импортирует browser/renderer |

Пакеты используют @parcel-panic/game, @parcel-panic/engine и @parcel-panic/engine/browser; относительный обход межпакетных границ запрещён. Core и Match доступны через index.ts. App domain framework-free. Внутренние правила App сохранены. Проверка scripts/architecture/check.mjs охватывает все три корня исходников и Vue SFC, включая imports, re-exports, type imports, literal dynamic imports, require и циклы. CSS @import и произвольные runtime-зависимости не анализируются. Headless tsconfig не включает DOM и глобальные Node-типы.
