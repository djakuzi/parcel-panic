# Архитектура Engine

engine/src/index.ts — FixedStep, PhysicsBody, integrate, collision и blendBody. Не импортирует Game, App, сеть или DOM. engine/src/browser/index.ts — FrameLoop, Renderer, RenderScene/BoxCommand/Color. Browser API не загружается headless-потребителем. Пакет локальный, ESM, exports двух точек входа; собственные tsconfig для headless и DOM. Не вводить ECS/Three.js без отдельного решения.
