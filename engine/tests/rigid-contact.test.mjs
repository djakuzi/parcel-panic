import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rigidContact, solveRigidContact, wrapAngle } from '../../.headless/engine/src/index.js';
const box = { halfX: 0.5, halfZ: 0.5 };
const body = (x, z, vx = 0, vz = 0, angle = 0) => ({ x, z, vx, vz, angle, spin: 0 });
test('rotated rectangle corners are considered by SAT', () => {
  const a = body(0, 0, 0, 0, Math.PI / 4);
  const b = body(1.13, 0);
  assert.ok(rigidContact(a, box, b, box));
  b.x = 1.3;
  assert.equal(rigidContact(a, box, b, box), null);
});
test('off-center collision transfers angular momentum', () => {
  const a = body(-0.7, 0.35, 4, 0),
    b = body(0, 0);
  assert.ok(solveRigidContact(a, { radius: 0.45 }, 1, b, box, 1) > 0);
  assert.ok(Math.abs(b.spin) > 0.1);
  assert.ok(b.vx > 0);
});
test('static rotated contact is bounded and does not move obstacle', () => {
  const a = body(0.55, 0.35, -2, -1, 0.4),
    b = body(0, 0);
  const before = { ...b };
  for (let i = 0; i < 8; i++) solveRigidContact(a, box, 1, b, box, 0);
  assert.deepEqual(b, before);
  assert.ok((rigidContact(a, box, b, box)?.penetration ?? 0) < 0.003);
  assert.ok(Object.values(a).every(Number.isFinite));
  assert.ok(Math.abs(wrapAngle(7)) <= Math.PI);
});
