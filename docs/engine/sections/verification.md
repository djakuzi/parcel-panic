# Проверки Engine

Из корня после npm ci: npm run verify:engine. TypeScript проверяет headless и browser отдельно, ESLint и Prettier — весь пакет, Node test — интеграцию, fixed step и коллизии без DOM. Регрессии существующих операций также входят в клиентские 29 cases. Изменения проверяются downstream Game и Client.
