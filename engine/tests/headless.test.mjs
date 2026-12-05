import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FixedStep, integrate, collide } from '../../.headless/engine/src/index.js';
test('headless engine integrates and collides without DOM', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const a = { x: 0, z: 0, vx: 1, vz: 0 };
  const b = { x: 1, z: 0, vx: 0, vz: 0 };
  const clock = new FixedStep(0.25);
  clock.advance(0.5, () => integrate(a, 0.25));
  assert.equal(a.x, 0.5);
  collide(a, b, 0.5, 0.5, 1, 1);
  assert.ok(Number.isFinite(a.x) && b.x > a.x);
});
