# AGENTS — Client

[Общие правила](../../AGENTS.md), [архитектура](../../docs/apps/client/architecture/index.md), [проверки](../../docs/apps/client/testing/sections/testing.md). App → публичный Match, Core, Config; Match → Game и Engine через package exports, Core и Config. Match не импортирует Vue/Pinia/App. Core — транспорт, DOM, input, storage/audio/clipboard. App — интерфейс, настройки и navigation; World/Network/Renderer не реактивны. Hash #room= и memory router сохраняются. Сетевой протокол v2 и тайминги неизменны. npm ci в корне и apps/client, затем команды клиента. Skills match-architecture, game-networking, ui-ux-design, ui-animation, visual-review. При затрагивании пакетов читайте их AGENTS.


Генераторы клиента находятся в scripts/generators. При изменении package.json клиента или tooling обновите версии документации командой npm run app:generate:docs-versions; проверьте npm run verify:docs-versions. [Правила](../../docs/apps/client/generators/rules/generateRule.md).
