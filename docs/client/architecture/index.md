# Архитектура клиента

- [Обзор архитектуры](sections/architecture.md): App, Game, Engine, Core, Config.
- [Правила зависимостей](rules/dependencies.md): публичные API и автоматический контроль.
- [Сетевой протокол](sections/networking.md): P2P, authority и валидация.

```mermaid
flowchart TD
  Main[main.ts] --> App
  App --> Game
  App --> Core
  App --> Config
  Game --> Engine
  Game --> Core
  Game --> Config
  Engine --> Core
  Engine --> Config
  Core --> Config
```
