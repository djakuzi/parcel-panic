# PARCEL PANIC / Sector 07

Экспериментальная 3D-игра о сортировке невозможных грузов. 120 секунд, три терминала, пять классов контейнеров и случайные аварии. Один оператор или два через Trystero/WebRTC. Версия 0.1.0 — играбельный прототип с завершённым одиночным циклом; реальный P2P и публикация не подтверждены.

## Быстрый запуск

Откройте автономный `standalone.html` из комплекта сборки обычным десктопным браузером. Для одиночной игры интернет не требуется. Для P2P рекомендуется HTTPS (или localhost), интернет и доступ к Nostr-реле; автономная сборка загружает Trystero с esm.sh, а Vite-сборка включает пакет.

Node.js 22+:

```sh
npm install
npm run dev
npm run build
npm run preview
npm run test:offline
npm test
npx playwright install chromium
npm run test:e2e
```

Без npm-зависимостей при наличии глобального `tsc` версии 5+:

```sh
npm run build:offline
python -m http.server 4173 --directory dist
```

Откройте http://localhost:4173. `dist/standalone.html` тоже можно открыть напрямую. Не запускайте `test:offline` после Vite build перед публикацией: он пересоздаёт dist.

## Управление

WASD / стрелки — движение; E — захват/отпускание ближайшего груза; Space — рывок; Q — стабилизирующий импульс; Esc — пауза. Доставьте квоту до истечения 120 секунд, не потеряв целостность станции. Цвет корпуса совпадает с цветом терминала. Отпущенный груз должен остановиться в его пределах.

## Кооператив

Создайте комнату в меню, скопируйте ссылку/код, отправьте напарнику. Гость открывает ссылку или вводит код; хост запускает смену. Только хост считает физику. Если связь прервана, не закрывайте вкладки. Переподключение в том же сеансе предусмотрено, но не проверено на реальной сети. Код — секрет приглашения. Не публикуйте его.

## Структура

- `src/world.ts` — независимая модель и физика.
- `src/renderer.ts` — WebGL и программная проекция 3D-геометрии.
- `src/protocol.ts`, `src/network.ts` — валидация и Trystero.
- `src/main.ts` — управление, UI, цикл, звук и локальные настройки.
- `tests/`, `e2e/` — проверки; `docs/` — проектные документы.

## Публикация

Создайте пустой публичный репозиторий `parcel-panic` в аккаунте GitHub. В распакованном исходном проекте выполните:

```sh
npm install
npm run format
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
# Если использован архив без .git:
# git init -b main
git add .
git commit -m 'chore: normalize formatting and lock dependencies'
git remote add origin https://github.com/djakuzi/parcel-panic.git
git push -u origin main
```

В Settings → Pages → Build and deployment выберите GitHub Actions. Запустите workflow Verify and publish. Ожидаемый адрес (ещё не опубликован): `https://djakuzi.github.io/parcel-panic/`. Публичная публикация исходников требует собственного решения о лицензии; внешних моделей/текстур нет.

Подробнее: [состояние](docs/PROJECT_STATE.md), [ограничения](docs/KNOWN_ISSUES.md), [архитектура](docs/ARCHITECTURE.md), [правила для агентов](AGENTS.md).
