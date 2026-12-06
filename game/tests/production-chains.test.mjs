import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DT,
  createWorld,
  getArena,
  completedStages,
  focusPriority,
  isPriorityOrder,
  nextStation,
  productionRoute,
} from '../../.headless/game/src/index.js';
import { spawnParcel } from '../../.headless/game/src/systems/spawn.js';
import { updateProcessing } from '../../.headless/game/src/systems/processing.js';
import { resolveDeliveries } from '../../.headless/game/src/systems/delivery.js';

function fixture(arenaId) {
  const w = createWorld(2, 'normal', 42, arenaId);
  w.parcels = [];
  w.nextId = 7;
  spawnParcel(w);
  return { w, c: w.parcels[0], arena: getArena(arenaId) };
}

test('priority cargo completes its fixed route in sequence on each arena', () => {
  const routes = {
    sector07: ['packer'],
    factory: ['magnet', 'packer'],
    reactor: ['magnet', 'volatile', 'packer'],
  };
  for (const [id, route] of Object.entries(routes)) {
    const { w, c, arena } = fixture(id);
    assert.equal(isPriorityOrder(c, w), true);
    assert.deepEqual(productionRoute(c, w), route);
    assert.equal(c.work, 0);
    Object.assign(c, arena.terminals[c.target]);
    resolveDeliveries(w);
    assert.equal(w.delivered, 0);
    assert.equal(w.parcels.length, 1);
    for (let i = 0; i < route.length; i++) {
      assert.equal(nextStation(c, w), route[i]);
      const wrong = route[i] === 'packer' ? arena.stations[0] : arena.packer;
      const before = c.work;
      Object.assign(c, { x: wrong.x, z: wrong.z });
      updateProcessing(w, DT);
      assert.equal(c.work, before);
      const station =
        route[i] === 'packer' ? arena.packer : arena.stations.find((s) => s.kind === route[i]);
      Object.assign(c, { x: station.x, z: station.z });
      for (let tick = 0; tick < 150; tick++) updateProcessing(w, DT);
      assert.equal(c.work, (i + 1) / route.length);
      assert.equal(completedStages(c, w), i + 1);
    }
    assert.equal(nextStation(c, w), null);
    c.assists = 1;
    c.age = 10;
    Object.assign(c, arena.terminals[c.target]);
    resolveDeliveries(w);
    assert.equal(w.delivered, 1);
    assert.equal(w.expressDelivered, 1);
    assert.equal(w.teamDelivered, 1);
    const base = c.kind === 'heavy' ? 150 : 100;
    const complex = c.kind === 'reactor' ? 100 : c.kind === 'fragile' ? 80 : 0;
    assert.equal(w.score, base + complex + 60 + 90 + 120);
  }
});

test('expired priority jobs retain the route but lose the timed teamwork bonus', () => {
  const { w, c, arena } = fixture('reactor');
  c.age = c.deadline + 1;
  assert.equal(isPriorityOrder(c, w), true);
  assert.equal(nextStation(c, w), 'magnet');
  c.work = 1;
  c.assists = 1;
  Object.assign(c, arena.terminals[c.target]);
  resolveDeliveries(w);
  assert.equal(w.delivered, 1);
  assert.equal(w.expressDelivered, 0);
  assert.equal(w.teamDelivered, 1);
  assert.equal(w.score, 260);
});

test('ordinary cargo and solo retain legacy routes', () => {
  const { w, c } = fixture('reactor');
  const solo = createWorld(1, 'normal', 42, 'reactor');
  assert.deepEqual(productionRoute(c, solo), ['magnet', 'volatile']);
  assert.deepEqual(productionRoute({ ...c, id: 8 }, w), ['magnet', 'volatile']);
  assert.deepEqual(productionRoute({ ...c, deadline: 0 }, w), ['magnet', 'volatile']);
  assert.deepEqual(productionRoute({ ...c, kind: 'heavy' }, w), []);
});

test('focus follows a held priority or earliest live deadline then expired jobs', () => {
  const { w, c } = fixture('factory');
  const newer = { ...c, id: 11, age: 30 };
  w.parcels.push(newer);
  assert.equal(focusPriority(w, 0), newer);
  w.players[0].held = c.id;
  assert.equal(focusPriority(w, 0), c);
  assert.equal(focusPriority(w, 1), newer);
  w.players[0].held = -1;
  newer.age = 40;
  assert.equal(focusPriority(w, 0), c);
  c.age = 40;
  assert.equal(focusPriority(w, 0), c);
});
