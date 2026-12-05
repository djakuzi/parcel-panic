import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWorld, step, EMPTY_INPUT, DT, TERMINALS, PROCESSOR } from '../../.headless/game/src/index.js';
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

test('sealed order requires processing, then delivers in solo', () => {
  const w = createWorld(1, 'rookie', 42);
  const c = w.parcels.find((parcel) => parcel.kind === 'sealed');
  assert.ok(c);
  w.parcels = [c];
  w.spawn = 10;
  Object.assign(c, { x: TERMINALS[c.target].x, z: TERMINALS[c.target].z, vx: 0, vz: 0 });
  step(w, [EMPTY_INPUT]);
  assert.equal(w.delivered, 0);
  Object.assign(c, { x: PROCESSOR.x, z: PROCESSOR.z, vx: 0, vz: 0 });
  Object.assign(w.players[0], { x: 1.3, z: 0, vx: 0, vz: 0 });
  step(w, [{ ...EMPTY_INPUT, stabilize: 1 }]);
  assert.equal(c.processed, true);
  Object.assign(c, { x: TERMINALS[c.target].x, z: TERMINALS[c.target].z, vx: 0, vz: 0 });
  step(w, [{ ...EMPTY_INPUT, stabilize: 1 }]);
  assert.equal(w.delivered, 1);
  assert.equal(w.score, 150);
});

test('two operators pass a parcel and earn a delivery bonus', () => {
  const w = createWorld(2, 'rookie', 42);
  const [a, b] = w.players;
  const c = w.parcels.find((parcel) => parcel.kind === 'standard');
  assert.ok(c);
  w.parcels = [c];
  w.spawn = 10;
  Object.assign(a, { x: -1.2, z: 0, facingX: 1, facingZ: 0, held: c.id });
  Object.assign(b, { x: 2, z: 0 });
  Object.assign(c, { x: -0.2, z: 0, vx: 0, vz: 0 });
  step(w, [{ ...EMPTY_INPUT, dash: 1 }, EMPTY_INPUT]);
  assert.equal(a.held, -1);
  assert.equal(c.lastThrower, 0);
  assert.ok(c.flight > 0 && c.vx > 0);
  for (let i = 0; i < 7; i++) step(w, [{ ...EMPTY_INPUT, dash: 1 }, EMPTY_INPUT]);
  step(w, [{ ...EMPTY_INPUT, dash: 1 }, { ...EMPTY_INPUT, grab: 1 }]);
  assert.equal(b.held, c.id);
  assert.equal(c.relayed, true);
  b.held = -1;
  Object.assign(c, { x: TERMINALS[c.target].x, z: TERMINALS[c.target].z, vx: 0, vz: 0 });
  step(w, [{ ...EMPTY_INPUT, dash: 1 }, { ...EMPTY_INPUT, grab: 1 }]);
  assert.equal(w.score, 175);
});
