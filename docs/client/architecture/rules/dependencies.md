# Границы слоёв и публичные API

| Источник | Разрешённые слои |
| --- | --- |
| main.ts | app/setup/bootstrap.ts |
| app | app, game, core, config |
| game | game, engine, core, config |
| engine | engine, core, config |
| core | core, config |
| config | config |

Внешние потребители Core, Engine, Game импортируют только соответствующий index.ts; внутри слоя разрешены локальные импорты, в том числе прямые импорты leaf-модулей. Config предоставляет отдельные конфигурационные модули. Game runtime скрывает API движка и объединяет fixed step, frame loop, renderer и интерполяцию. App controller не импортирует Engine и управляет runtime через game/index.ts. Изменение порядка симуляции и формата протокола не предусмотрено.

В App: setup компонует; router выбирает view/overlay; layouts собирают представления; view и overlay используют features, shared, stores и domain; доступ к providers ограничен sessionActions.ts. Feature не импортирует соседний feature, view/overlay/layout/provider; stores используют domain/shared и не импортируют UI, а shared не импортирует вышестоящие области. Domain не импортирует фреймворки или Core, допускает только типы публичного Game API и Config. Game runtime доступен только sessionController. Trystero доступен только своему Core-адаптеру; Vue, Pinia и Vue Router — только App вне domain.

`scripts/check-architecture.mjs` анализирует локальные зависимости через TypeScript AST и Vue SFC parser. Контролируются imports, exports from, import type, литеральные dynamic import и require. Циклы запрещены, в том числе type-only. Неразрешённые пути, нелитеральные зависимости и import.meta.glob требуют явного изменения политики. CSS-файлы включены как конечные узлы, их внутренние @import не анализируются. Это статическая проверка известных синтаксических форм, не доказательство отсутствия всех возможных runtime-зависимостей. Политика: scripts/architecture/policy.mjs; тесты: tests/architecture.test.mjs. Запускается из npm run lint, регрессии — npm run test:architecture и npm test.
