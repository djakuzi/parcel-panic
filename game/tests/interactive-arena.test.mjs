import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DT,
  MATCH_DURATION,
  createWorld,
  getArena,
  controlActive,
  flowMultiplier,
  dualControl,
  inHandoff,
  dispatchWindow,
} from '../../.headless/game/src/index.js';
import { updateParcels } from '../../.headless/game/src/systems/parcels.js';
import { updateEquipment } from '../../.headless/game/src/systems/equipment.js';
import { updateProcessing } from '../../.headless/game/src/systems/processing.js';
import { resolveDeliveries } from '../../.headless/game/src/systems/delivery.js';

test('free operator reverses factory belt or suppresses reactor flow while on control pad', () => {
  for (const id of ['factory', 'reactor']) {
    const w = createWorld(2, 'normal', 42, id);
    const arena = getArena(id);
    const zone = arena.flowZones[0];
    const c = { ...w.parcels[0], x: zone.x, z: zone.z, vx: 0, vz: 0 };
    w.parcels = [c];
    const [p] = w.players;
    assert.equal(flowMultiplier(w), 1);
    updateParcels(w, DT);
    assert.ok(c.vx * zone.ax + c.vz * zone.az > 0);
    Object.assign(c, { x: zone.x, z: zone.z, vx: 0, vz: 0 });
    Object.assign(p, arena.controlPad);
    assert.equal(controlActive(w), true);
    assert.equal(flowMultiplier(w), id === 'factory' ? -1 : 0);
    updateParcels(w, DT);
    if (id === 'factory') assert.ok(c.vx < 0);
    else assert.equal(c.vz, 0);
    p.held = c.id;
    assert.equal(controlActive(w), false);
    p.held = -1;
    Object.assign(p, arena.starts[0]);
    assert.equal(flowMultiplier(w), 1);
    const solo = createWorld(1, 'normal', 42, id);
    Object.assign(solo.players[0], arena.controlPad);
    assert.equal(controlActive(solo), false);
  }
});

test('two free operators synchronize equipment and keep the gate open after departure', () => {
  for (const id of ['sector07', 'factory', 'reactor']) {
    const w = createWorld(2, 'normal', 42, id);
    const arena = getArena(id);
    const [a, b] = w.players;
    Object.assign(a, arena.switchPad);
    Object.assign(b, arena.powerPad);
    assert.equal(dualControl(w), true);
    updateEquipment(w, DT);
    assert.equal(w.gateTime, 6);
    const c = { ...w.parcels[0], kind: 'magnet', work: 0 };
    Object.assign(c, arena.stations[0]);
    w.parcels = [c];
    for (let i = 0; i < 30; i++) updateProcessing(w, DT);
    assert.equal(c.work, 1);
    assert.equal(c.assists & 16, 16);
    b.held = c.id;
    assert.equal(dualControl(w), false);
    b.held = -1;
    Object.assign(a, arena.starts[0]);
    Object.assign(b, arena.starts[1]);
    updateEquipment(w, DT);
    assert.ok(w.gateTime > 5.9);
  }
});

test('handoff pad brakes released cargo but does not change solo motion', () => {
  const a = createWorld(2, 'normal', 42);
  const b = createWorld(1, 'normal', 42);
  const pad = getArena(a.arenaId).handoffPad;
  for (const w of [a, b]) {
    const c = { ...w.parcels[0], x: pad.x, z: pad.z, vx: 3, vz: 0, spin: 2 };
    w.parcels = [c];
    updateParcels(w, DT);
  }
  assert.equal(inHandoff(a, pad), true);
  assert.equal(inHandoff(b, pad), false);
  assert.ok(a.parcels[0].vx < b.parcels[0].vx);
  assert.ok(a.parcels[0].spin < b.parcels[0].spin);
});

test('dispatch windows add 80 only to assisted successful deliveries while active', () => {
  for (const elapsed of [0, 20, 25, 30, 60, 65, 70, 100, 110]) {
    for (const assisted of [false, true]) {
      const w = createWorld(2, 'normal', 42);
      w.time = MATCH_DURATION - elapsed;
      const active = elapsed % 40 >= 20 && elapsed % 40 < 30;
      assert.equal(dispatchWindow(w) > 0, active);
      const c = { ...w.parcels[0], kind: 'standard', work: 1, assists: assisted ? 1 : 0 };
      Object.assign(c, getArena(w.arenaId).terminals[c.target]);
      w.parcels = [c];
      resolveDeliveries(w);
      assert.equal(w.delivered, 1);
      assert.equal(w.score, 100 + (assisted ? 60 + (active ? 80 : 0) : 0));
      resolveDeliveries(w);
      assert.equal(w.delivered, 1);
    }
  }
});
