import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DT,
  EMPTY_INPUT,
  createWorld,
  getArena,
  operatorRole,
  operatorSpeed,
  engineerPowered,
  priorityKind,
} from '../../.headless/game/src/index.js';
import { applyStabilize } from '../../.headless/game/src/mechanics/stabilize.js';
import { updateProcessing } from '../../.headless/game/src/systems/processing.js';
import { spawnParcel } from '../../.headless/game/src/systems/spawn.js';
import { resolveDeliveries } from '../../.headless/game/src/systems/delivery.js';

test('solo speed is unchanged and duo roles preserve heavy cooperation', () => {
  const solo = createWorld(1, 'normal', 42);
  const duo = createWorld(2, 'normal', 42);
  assert.equal(operatorRole(solo, 0), 'universal');
  assert.equal(operatorRole(duo, 0), 'logistics');
  assert.equal(operatorRole(duo, 1), 'engineer');
  assert.equal(operatorSpeed(solo, 0), 6.4);
  assert.equal(operatorSpeed(solo, 0, 'standard'), 5);
  assert.equal(operatorSpeed(solo, 0, 'heavy'), 3.4);
  assert.equal(operatorSpeed(duo, 0), 7);
  assert.equal(operatorSpeed(duo, 0, 'standard'), 5.6);
  assert.equal(operatorSpeed(duo, 1), 6.4);
  assert.equal(operatorSpeed(duo, 1, 'standard'), 5);
  for (const i of [0, 1]) {
    assert.equal(operatorSpeed(duo, i, 'heavy'), 2);
    assert.equal(operatorSpeed(duo, i, 'heavy', true), 4.6);
  }
});

test('engineer transfers energy only once per action and cools at extended range', () => {
  const w = createWorld(2, 'normal', 42);
  const [logistics, engineer] = w.players;
  Object.assign(logistics, { x: 0, z: 0, energy: 50 });
  Object.assign(engineer, { x: 1, z: 0, energy: 100 });
  const c = { ...w.parcels[0], kind: 'volatile', heat: 9, x: 4.7, z: 0 };
  w.parcels = [c];
  const input = { ...EMPTY_INPUT, stabilize: 1 };
  applyStabilize(w, engineer, input);
  assert.equal(logistics.energy, 66);
  assert.equal(engineer.energy, 80);
  assert.equal(c.heat, 1);
  applyStabilize(w, engineer, input);
  assert.equal(logistics.energy, 66);
  assert.equal(engineer.energy, 80);
  logistics.energy = 85;
  applyStabilize(w, engineer, { ...input, stabilize: 2 });
  assert.equal(logistics.energy, 85);
});

test('engineer cannot transfer energy through closed gates', () => {
  const w = createWorld(2, 'normal', 42);
  const gate = getArena(w.arenaId).gate;
  const [logistics, engineer] = w.players;
  Object.assign(logistics, { x: gate.x, z: gate.z - 0.9, energy: 40 });
  Object.assign(engineer, { x: gate.x, z: gate.z + 0.9, energy: 100 });
  applyStabilize(w, engineer, { ...EMPTY_INPUT, stabilize: 1 });
  assert.equal(logistics.energy, 40);
  w.gateTime = 1;
  applyStabilize(w, engineer, { ...EMPTY_INPUT, stabilize: 2 });
  assert.equal(logistics.energy, 56);
});

test('powered engineer speeds a nearby logistics operation and awards one team assist', () => {
  for (const id of ['sector07', 'factory', 'reactor']) {
    const w = createWorld(2, 'normal', 42, id);
    const arena = getArena(id);
    const station = arena.stations[0];
    const [logistics, engineer] = w.players;
    const c = { ...w.parcels[0], kind: 'magnet', work: 0, x: station.x, z: station.z };
    w.parcels = [c];
    Object.assign(logistics, { x: station.x, z: station.z + 1 });
    Object.assign(engineer, arena.powerPad);
    assert.equal(engineerPowered(w), true);
    for (let i = 0; i < 30; i++) updateProcessing(w, DT);
    assert.equal(c.work, 1);
    assert.equal(c.assists & 16, 16);
    const terminal = arena.terminals[c.target];
    Object.assign(c, terminal);
    resolveDeliveries(w);
    assert.equal(w.delivered, 1);
    assert.equal(w.teamDelivered, 1);
    assert.equal(w.score, 260);
  }
});

test('priority contracts use the arena cargo type and the existing express deadline', () => {
  for (const id of ['sector07', 'factory', 'reactor']) {
    const a = createWorld(2, 'normal', 42, id);
    const b = structuredClone(a);
    for (const w of [a, b]) {
      w.parcels = [];
      w.nextId = 7;
      spawnParcel(w);
      assert.equal(w.parcels[0].kind, priorityKind(w));
      assert.equal(w.parcels[0].deadline, 38);
    }
    assert.deepEqual(a, b);
  }
});
