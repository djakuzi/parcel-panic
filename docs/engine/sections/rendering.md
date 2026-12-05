# Рендеринг

Browser API экспортирует Renderer и FrameLoop. WebGL — ортографические коробки, Canvas2D — fallback. RenderScene не содержит World. Match строит команды, управляет временем кадра и ресурсами. GPU и cross-browser требуют отдельного измерения; существующий CI Chromium не подтверждает аппаратное ускорение.
