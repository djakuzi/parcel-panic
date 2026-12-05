# Архитектура

Client содержит App, Core, Config и Match; Game и Engine — самостоятельные локальные npm-пакеты. Правила симуляции сохраняются в Game, а браузер, WebRTC и UI не загружаются в headless-режиме.

World — типизированные массивы Player/Parcel, последовательные системы-функции и состояние seed LCG. ECS не внедрён. Симуляция 60 Hz; Game выполняет один тик, Match координирует fixed step, снапшоты, паузу, ввод и графику. Гость не симулирует авторитетную физику. UI получает скалярные DTO, обновляемые с прежней частотой.

Renderer получает RenderScene: WebGL использует ортографическую проекцию, один буфер и программу; Canvas2D — fallback с сортировкой коробок. Физическая динамика планарная XZ. AudioContext и localStorage принадлежат Core; управление сеансом и команды — Match.

См. [Engine](../../../../engine/index.md), [Game](../../../../game/index.md), [Match](match-flow.md) и [границы](../rules/dependencies.md).
