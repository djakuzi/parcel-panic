# Проверки Engine

Из корня после npm ci: npm run verify:engine. TypeScript проверяет headless и browser отдельно, ESLint и Prettier — весь пакет, Node test — интеграцию, fixed step и коллизии без DOM. Регрессии существующих операций также входят в клиентские 29 cases. Изменения проверяются downstream Game и Client.


Performance 1.0: rendering-cache.test.mjs проверяет инвалидирование всех параметров геометрии, reuse при смене цвета/света, вытеснение невостребованных записей, рост и переиспользование VertexStream. CPU_PACK_SAMPLE сравнивает uncached meshBox + number[] с cached geometry + VertexStream в одном процессе, 240 коробок (180 неподвижны), 10 warmup и 50 измеряемых кадров. Проверяется точное равенство Float32Array каждого кадра; p95 выводится без нестабильного порога времени. Это синтетическая CPU-подготовка коробок, не полный draw и не GPU benchmark. Headless test config включает чистые renderer helpers, публичный headless API не изменён.


Performance 2.0: packing.test.mjs проверяет совпадение backface culling с проекцией, корректность консервативного отсечения при yaw/offset, порядок и alpha shadow template, валидацию staticRanges. Client scene test проверяет неизменность диапазонов на трёх аренах между кадрами. E2E проверяет отсутствие повторных статических загрузок на измеряемых кадрах, размер динамического upload, число draw calls и WebGL getError. Визуальное соответствие шейдера и отсутствие артефактов на реальном GPU требуют просмотра кадров.


Performance 3.0: shape-cache.test.mjs сравнивает динамическую упаковку с исходной мировой геометрией при вращениях и перемещениях (погрешность Float32 до 2e-6), проверяет повторное использование после смены цвета и вытеснение при 512 различных размерах. Client проверяет гистерезис и границы adaptive resolution; браузерный тест искусственно замедляет кадры, чтобы проверить снижение framebuffer при прежнем CSS viewport. Fixed benchmark отключает adaptive. Реальная частота и длительная память требуют подтверждения.
