# Архитектура клиента

- [Обзор](sections/architecture.md)
- [Технологический стек](sections/stack.md)
- [App](sections/app-flow.md)
- [Core](sections/core-flow.md)
- [Match](sections/match-flow.md)
- [Ввод](sections/input-flow.md)
- [Правила зависимостей](rules/dependencies.md)
- [Сетевой протокол](sections/networking.md)

~~~mermaid
flowchart TD
  Main[main.ts] --> App
  App --> Match
  App --> Core
  Match --> Game
  Match --> Engine
  Match --> Core
  Game --> Engine
~~~
