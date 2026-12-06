# Проверки Game

Из корня после npm ci: npm run verify:game. TypeScript без DOM, ESLint, форматирование и Node test полного seeded headless-прогона. Исходные регрессионные cases и live P2P остаются обязательными для клиентского потребителя.


Gameplay 7.0: operators.test.mjs checks solo and duo speed rules, heavy cooperation, energy transfer edge, cooling range, closed-gate occlusion, powered station assist and arena-specific seeded express cargo. Tests are controlled fixtures, not proof of successful real shifts.


Gameplay 8.0: production-chains.test.mjs проверяет порядок станций на каждой арене, преждевременную доставку, неверные станции, точные границы этапов, одноразовый timed teamwork bonus, просрочку, legacy Solo и динамический выбор фокуса. Client cases проверяют HUD, смену подсказки и сцену, отсутствие мутации World и звук на границах. Это fixtures, не ручное прохождение смен.


Gameplay 9.0: interactive-arena.test.mjs covers active/free/solo controls, reversed/suppressed flows, synchronized station and gate, handoff braking, assisted dispatch reward boundaries and removal. Reachability grid includes new pads. Client checks authoritative equipment/dispatch projection and changed scene. These are fixtures, not actual playtest.
