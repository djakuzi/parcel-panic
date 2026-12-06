# Рендеринг

Browser API экспортирует Renderer и FrameLoop. RenderScene содержит нейтральные команды коробок, мягких теней, камеры и света. World остаётся в Game/Match. WebGL и Canvas2D используют одну геометрию meshBox: плоские грани или восьмиугольные кольца с фасками, yaw, наружные нормали, направленное и окружающее освещение. Контактные тени — полупрозрачные эллипсы, следующие за объектами; в WebGL радиальный градиент интерполируется на треугольниках. Ground, shadow и object passes разделены. Canvas2D сортирует видимые грани по глубине и использует радиальный градиент.

Камера сохраняет направление проекции и обзор арены, плавно меняет композицию между меню и матчем; prefers-reduced-motion отключает переход камеры. Match задаёт внешний вид и локальные подсказки, не меняет физику. Контактные тени не являются shadow maps; PBR, отражения, полноценное затенение между объектами и импорт моделей не внедрены. Производительность и GPU на физических устройствах требуют измерения. E2E сохраняет снимки меню/матча и принудительно проверяет Canvas2D.


## Performance 1.0

Геометрия meshGeometry отделена от освещения shadeFace. GeometryCache индексирует по координатам, размерам, yaw и bevel, а не по цвету, освещению или позиции в массиве команд. Два переиспользуемых Map содержат только команды текущего/предыдущего кадра, поэтому движущиеся объекты не накапливают исторические записи. Смена геометрии инвалидирует запись; динамическое освещение по прежним формулам рассчитывается каждый кадр. Canvas2D использует тот же кеш, порядок painter сохранён.

WebGL VertexStream переиспользует Float32Array, пишет семь компонентов вершины напрямую, удваивает ёмкость только при необходимости и передаёт активный subarray через bufferSubData. GPU bufferData выделяет ёмкость только при росте; при dispose освобождаются WebGL resources и CPU cache. Три прохода ground/shadows/objects и параметры шейдеров сохранены. Статические вершины всё ещё загружаются каждый кадр: это оптимизация CPU tessellation и буферов, не static VBO batching или instancing. Ёмкость хранит максимальный размер за сессию renderer, сбрасывается при dispose. Context loss recovery не добавлен.

Renderer.metrics сообщает hits/misses геометрии, число загруженных вершин, draw calls, байты активного upload и ёмкость GPU-буфера. Для Canvas2D GPU-показатели равны нулю. Match публикует эти показатели рядом с FPS/p95 только при новой выборке, не на каждом кадре.


## Performance 2.0

Match помечает до двух упорядоченных staticRanges (start inclusive, end exclusive): базовый пол и неподвижные ограждения/терминалы. Renderer проверяет границы и непересечение проходов; неверные hints игнорируются. Static VBO хранит позицию, исходный цвет/alpha и нормаль; ключ включает значения всех команд диапазона, а не свет/камеру. При изменении диапазона или материалов bufferData(STATIC_DRAW) обновляет буфер; неизменные диапазоны не передаются заново. Динамический stream использует stride 40 bytes и bufferSubData. Шейдер повторяет формулу shadeFace; нормаль нулевой длины обозначает незатенённые тени. Порядок исходных команд, ground/shadow/object и depth/blend сохраняются; число draw calls может вырасти с трёх до семи. Static VBO освобождается при исчезновении диапазона или dispose. Canvas2D сохраняет CPU-освещение и прежний путь.

Backface culling использует скалярное произведение нормали с cross двух осей ортографической проекции (с запасом у касательных). Динамические коробки целиком вне XY clip отклоняются консервативной проверкой проекции AABB с учётом yaw и камеры; статический VBO клиппируется GPU. Тени сохраняют исходные 16 сегментов и четыре радиуса/alpha, но триангуляция единичного эллипса вычисляется один раз. GPU uploadBytes включает фактическую активную динамическую загрузку и статические обновления; staticUploadBytes отдельно, vertices — все отправленные на draw вершины, culledVertices — отсечённые обратные грани, culledBoxes — целиком отклонённые динамические команды. cacheHits/misses теперь относятся только к запрошенной CPU-геометрии, поэтому несопоставимы напрямую с Performance 1.0. GPU-время не измерено; instancing и context loss recovery не добавлены.


## Performance 3.0

ShapeCache хранит до 128 локальных форм по width/height/depth/bevel, независимо от позиции, yaw и цвета. FIFO вытесняет старые размеры; appendDynamic преобразует вершины и нормали прямо в VertexStream, не создавая world-space Face[] для каждой детали. Static VBO и Canvas2D остаются на прежнем пути. GPU instancing не введён: порядок команд и количество draw calls сохраняются. Renderer.draw принимает отдельный resolutionScale, умножающий min(devicePixelRatio, quality) до округления framebuffer. CSS viewport, правила мира и P2P не меняются. Shape hits/misses/count измеряются отдельно. Ограничение кеша не доказывает отсутствие всех утечек.


## Performance 4.0

GpuTimer uses optional WebGL1 EXT_disjoint_timer_query. Every 15 render calls a TIME_ELAPSED query can be issued, with at most four pending queries. Only available results are read; no gl.finish or synchronous wait for result. Disjoint/context loss discards pending timings, dispose releases queries. Latest gpuMs is nullable, gpuSamples counts accepted results, gpuPending reports outstanding queries, gpuSupported indicates extension availability. Timer includes clear, dynamic upload and draw calls (static batch rebuild before timer is excluded); not whole-frame/compositor time or CPU time. Canvas2D and unsupported WebGL report null, not zero. GPU context restoration is not implemented.


Visual Design 12.0: optional RenderScene.background Color sets WebGL clearColor and Canvas2D fill; callers omitting it retain original defaults. No new shader, depth or light formula. The Match scene classifies the low entrance conveyor as ground to avoid painter-order occlusion; static ranges still respect pass boundaries.
