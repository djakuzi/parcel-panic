# Skills клиента Parcel Panic

Плагин `parcel-panic-client`, marketplace `parcel-panic-local`. Все восемь навыков лежат в `.ai-core/client/skills/` и применяются к реальной реализации клиента, а не к механикам Blind.

| Skill | Назначение |
|---|---|
| `game-architecture` | Архитектура и владение модулями |
| `game-design` | Механики и баланс |
| `game-physics` | Физика и детерминизм |
| `game-networking` | P2P и синхронизация |
| `game-rendering` | WebGL / Canvas |
| `ui-ux-design` | UI/UX и взаимодействия |
| `ui-animation` | Анимация и обратная связь |
| `visual-review` | Визуальный аудит |

## Подключение

Структура манифестов соответствует локальному шаблону Blind/development. Для Claude Code локальный marketplace находится в `.ai-core/.claude-plugin/marketplace.json`, манифест клиента — в `.ai-core/client/.claude-plugin/plugin.json`. При необходимости из корня репозитория добавьте локальный marketplace командой:

```text
/plugin marketplace add ./.ai-core
/plugin install parcel-panic-client@parcel-panic-local
```

Для Codex: используйте локальный marketplace проекта `.agents/plugins/marketplace.json`, подключите `parcel-panic-client` через интерфейс плагинов. Настройки клиента: `apps/client/.codex/config.toml`. Локальное подключение зависит от поддержки plugin API и доверия к рабочей папке в установленной версии агента. Настройки Claude Code клиента — `apps/client/.claude/settings.json`; путь marketplace задан относительно корня проекта, как в Blind.

Вызов по шаблону Blind: Claude Code — `/parcel-panic-client:game-architecture`, Codex — `$game-architecture`. Если плагин не обнаруживается, прочитайте нужный SKILL.md напрямую и проверьте рабочую папку/локальные настройки. Фактическая установка в пользовательском окружении не выполнялась.

Никаких новых npm-зависимостей, hooks, MCP-серверов, внешних установщиков, секретов или автоматических правок кода. `INSTALLED_BY_DEFAULT` в манифесте — политика локального marketplace, не подтверждение установки у пользователя.

## Проверка

Из корня репозитория:

```sh
node --test .ai-core/tests/skills.test.mjs
```

Проверка выполняется также в workflow AI / Verify. Для проверки реальной интеграции после подключения откройте сессию агента, убедитесь, что все восемь skills обнаружены, и вызовите один skill на read-only задаче. Не утверждайте, что эти действия выполнены, без наблюдаемого результата.

[Правила поддержки skills](../rules/skills.md).
