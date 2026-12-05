import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWorld, step, EMPTY_INPUT, DT } from '../../.headless/game/src/index.js';
test('seeded headless matches reproduce complete state and terminate', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const a = createWorld(2, 'rookie', 42),
    b = createWorld(2, 'rookie', 42);
  for (let i = 0; i < 7500; i++) {
    step(a, [EMPTY_INPUT, EMPTY_INPUT], DT);
    step(b, [EMPTY_INPUT, EMPTY_INPUT], DT);
  }
  assert.deepEqual(a, b);
  assert.notEqual(a.status, 'running');
  assert.ok(Number.isFinite(a.score));
});
