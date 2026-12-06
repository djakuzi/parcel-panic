---
name: game-networking
description: >-
  Сетевые комнаты, handshake, Trystero/WebRTC, host authority, snapshots, input counters, reconnect, таймауты и валидация. Use when modifying P2P protocol, synchronization or connectivity in Parcel Panic.
---

# Game Networking

Применять к Parcel Panic, а не к архитектуре Blind. Пути ниже относительно корня репозитория. Сначала прочитай AGENTS.md и инструкции затронутого модуля; сверяй правила с текущим кодом. Не меняй продуктовые решения вне задачи.

## Источники
- `docs/apps/client/architecture/sections/networking.md`
- `docs/apps/client/architecture/rules/dependencies.md`
- `docs/apps/client/testing/sections/testing.md`
- `docs/project/projectState/sections/known-issues.md`
- `apps/client/src/match/network/protocol.ts`
- `apps/client/src/match/network/session.ts`
- `apps/client/src/match/authority/authoritative.ts`
- `apps/client/src/core/network/adapters/trystero/index.ts`
- `apps/client/src/config/configs/network.ts`
- `apps/client/e2e/game.spec.ts`

## Порядок работы
1. Разделяй сырой транспорт Core, проверяемый Match protocol и сценарий сессии Match. Сетевой гость не выполняет авторитетную физику.
2. Проверь валидность входных данных, размер и частоту сообщений, роли, привязку peer, токен, последовательность input и backpressure. Не логируй секретные коды комнат.
3. Сохрани протокол v5 при рефакторинге. Изменение формата требует версии, совместимости обоих клиентов, тестов и ADR.
4. Проверь просроченный ввод, потерю соединения, повторный handshake, интерполяцию и отсутствие повторения действий. Не обещай reconnect после reload, host migration или гарантированное соединение без TURN.
5. Не добавляй сервер, платные реле или чужие TURN credentials. Отличай сигналинг от игрового канала и указывай сетевые ограничения.

## Проверка результата
- npm test: валидация, stale input и имитированные endpoint.
- npm run build; npx playwright install chromium; PP_LIVE_P2P=1 npm run test:e2e -- --grep 'two real P2P contexts'.
- Два контекста Chromium не равны двум физическим сетям. Отдельно фиксируй реальные устройства/NAT, задержку, packet loss и reconnect.

Команды клиента выполняются в `apps/client/`. Указывай проверенный revision, команды, фактические результаты и непроверенные сценарии. Не объявляй CI, визуальный аудит или измерение успешным без результата.

## Связанные skills
- game-architecture — границы слоёв.
- game-physics — детерминированный host tick.
