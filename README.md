# PARCEL PANIC / Sector 07

Браузерная 3D-игра о сортировке аномальных грузов. 120 секунд, три терминала, пять классов грузов, solo или два оператора через WebRTC/Trystero.

[Играть онлайн](https://djakuzi.github.io/parcel-panic/) · [Документация](https://djakuzi.github.io/parcel-panic/docs/) · [Исходники](https://github.com/djakuzi/parcel-panic)

## Запуск

~~~sh
npm ci
cd apps/client
npm ci
npm run dev
~~~

Из apps/client: npm run build, npm run build:offline, npm run preview. Готовый dist/standalone.html запускается без сети в solo. WASD/стрелки — движение, E — захват, Q — стабилизация, Space — рывок, Esc — пауза. Для P2P используйте HTTPS, секретный код комнаты и доступные публичные реле.

## Модули

- engine: @parcel-panic/engine (headless) и /browser.
- game: @parcel-panic/game, независимые правила и World.
- apps/client: App, Core, Match, Config.
- apps/documentation: независимый Docusaurus.
- docs: project, apps, engine, game.
- .ai-core: три плагина skills.

## Проверки

Из корня: npm run verify:engine, npm run verify:game, npm run verify:client, npm run verify. Из apps/client: npx playwright install chromium, npm run test:e2e. Live P2P: PP_LIVE_P2P=1 npm run test:e2e -- --grep "two real P2P contexts". Документация: npm ci и npm run build в apps/documentation.

[Общие правила](docs/project/code/index.md) · [Состояние](docs/project/projectState/sections/project-state.md) · [Ограничения](docs/project/projectState/sections/known-issues.md) · [Публикация](docs/project/workflow/sections/deployment.md). CI не меняет исходники. Лицензия должна быть выбрана владельцем.
