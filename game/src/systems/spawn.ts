import { KINDS, MAX_PARCELS, SPAWN_INTERVALS, type Kind } from '../config/game.js';
import { notice, random } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function spawnParcel(w: World, kind?: Kind) {
  if (w.parcels.length >= MAX_PARCELS) return;
  const x = (random(w) - 0.5) * 16,
    z = 4.4 + random(w) * 1.8;
  w.parcels.push({
    id: w.nextId++,
    kind: kind ?? KINDS[Math.floor(random(w) * KINDS.length)],
    target: Math.floor(random(w) * 3),
    x,
    z,
    vx: 0,
    vz: 0,
    heat: 0,
    age: 0,
    processed: false,
    flight: 0,
    lastThrower: -1,
    relayed: false,
  });
}

export function updateSpawning(w: World, dt: number) {
  w.spawn -= dt;
  if (w.spawn <= 0) {
    spawnParcel(w);
    w.spawn = SPAWN_INTERVALS[w.difficulty] / (w.players.length === 2 ? 1.35 : 1);
    if (w.parcels.length >= 14) {
      w.integrity -= 4;
      notice(w, 'Переполнение склада −4%');
    }
  }
}
