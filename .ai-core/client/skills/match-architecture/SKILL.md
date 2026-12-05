---
name: match-architecture
description: >-
  Клиентский Match: lifecycle, авторитетный хост, ввод, P2P, снимки, интерполяция и представление. Use for coordinating sessions and module boundaries.
---

# match-architecture

Сначала прочитай AGENTS.md и инструкции затронутых модулей. Пути от корня; меняй только согласованную область.

## Источники
- `docs/apps/client/architecture/sections/match-flow.md`
- `docs/apps/client/architecture/rules/dependencies.md`
- `apps/client/src/match/index.ts`
- `apps/client/src/match/session/controller.ts`
- `apps/client/src/match/runtime/runtime.ts`

## Порядок работы
1. Match принимает структурные UI и preferences порты; не импортирует Vue, Pinia или App.
2. Game содержит правила, Match координирует команды и сеть. Не дублируй step, не меняй v1 при рефакторинге.
3. Сохрани solo, host и guest, паузу, таймауты, invite URL, release ресурсов; не создавай сервер.

## Проверка результата
- npm run architecture:check из корня, verify:client, E2E и live P2P.
- Укажи фактический revision, проверенные сценарии и ограничения реальной сети.

## Связанные skills
- game-networking — смежная область.
- game-architecture — смежная область.
- engine-architecture — смежная область.
