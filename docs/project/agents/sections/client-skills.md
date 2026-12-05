# Skills Parcel Panic

Три локальных плагина в .ai-core; marketplace parcel-panic-local. Из корня Claude Code: /plugin marketplace add ./.ai-core, /plugin install parcel-panic-client@parcel-panic-local (аналогично game и engine). Codex — локальный marketplace .agents/plugins/marketplace.json. При недоступности плагина читайте SKILL.md напрямую. Установка в конкретной версии агента не подтверждена.

| Плагин | Skills |
|---|---|
| parcel-panic-client | `game-networking`, `ui-animation`, `ui-ux-design`, `visual-review`, `match-architecture` |
| parcel-panic-game | `game-architecture`, `game-design` |
| parcel-panic-engine | `game-physics`, `game-rendering`, `engine-architecture` |

Проверка: node --test .ai-core/tests/skills.test.mjs.


Локальные настройки Claude используют пути относительно владельца: ../../.ai-core из apps/client; ../.ai-core из engine и game. Тест проверяет разрешение до единого marketplace; фактическое подключение в приложении агента не подтверждено.
