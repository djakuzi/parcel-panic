# Проверки кода

Корневой npm ci устанавливает общие инструменты и локальные пакеты. npm ci в apps/client устанавливает клиент; документация независима. npm run verify:engine, verify:game, verify:client, verify выполняются из корня. npm run architecture:check и npm run test:architecture проверяют межпакетные импорты. Browser smoke, P2P и обе сборки остаются gates публикации.


Client дополнительно проверяет версии документации без записи через npm run verify:docs-versions. См. [проверки клиента](../../../apps/client/code/rules/code-verification.md). Проверки не исправляют исходники; команды форматирования и lint:fix запускаются отдельно.
