import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FixedStep, integrate, collide, collideBoxes, collideCircleBox } from '../../.headless/engine/src/index.js';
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

test('coincident circular bodies separate without a huge correction', () => {
  const a = { x: 0, z: 0, vx: 0, vz: 0 };
  const b = { ...a };
  collide(a, b, 0.45, 0.45, 1, 1);
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 0.9) < 0.001);
});

test('box contacts and circle inside static box resolve along a valid normal', () => {
  const a = { x: 0, z: 0, vx: 1, vz: 0 };
  const b = { x: 0.7, z: 0.1, vx: 0, vz: 0 };
  collideBoxes(a, b, { x: 0.5, z: 0.5 }, { x: 0.5, z: 0.5 }, 1, 1);
  assert.ok(Math.abs(b.x - a.x - 1) < 1e-8);
  const wall = { x: 0, z: 0, vx: 0, vz: 0 };
  const p = { ...wall };
  collideCircleBox(p, wall, 0.45, { x: 0.35, z: 1.45 }, 1, 0);
  assert.equal(wall.x, 0);
  assert.ok(Math.abs(Math.abs(p.x) - 0.8) < 1e-8);
});
