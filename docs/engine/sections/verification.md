# Проверки Engine

Из корня после npm ci: npm run verify:engine. TypeScript проверяет headless и browser отдельно, ESLint и Prettier — весь пакет, Node test — интеграцию, fixed step и коллизии без DOM. Регрессии существующих операций также входят в клиентские 29 cases. Изменения проверяются downstream Game и Client.


Performance 1.0: rendering-cache.test.mjs проверяет инвалидирование всех параметров геометрии, reuse при смене цвета/света, вытеснение невостребованных записей, рост и переиспользование VertexStream. CPU_PACK_SAMPLE сравнивает uncached meshBox + number[] с cached geometry + VertexStream в одном процессе, 240 коробок (180 неподвижны), 10 warmup и 50 измеряемых кадров. Проверяется точное равенство Float32Array каждого кадра; p95 выводится без нестабильного порога времени. Это синтетическая CPU-подготовка коробок, не полный draw и не GPU benchmark. Headless test config включает чистые renderer helpers, публичный headless API не изменён.
