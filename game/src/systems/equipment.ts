import { dist } from '@parcel-panic/engine';
import { getArena } from '../scenes/arenas.js';
import { dualControl } from '../scenes/interactions.js';
import { radius } from '../entities/parcel.js';
import type { World } from '../world/types.js';

export function switchOccupied(w: World, except = -1) {
  const { switchPad: SWITCH } = getArena(w.arenaId);
  return w.players.some((p, i) => i !== except && dist(p, SWITCH) <= SWITCH.radius);
}

export function updateEquipment(w: World, dt: number) {
  const { gate: GATE } = getArena(w.arenaId);
  const pressed = switchOccupied(w);
  const inDoor = (x: number, z: number, r: number) =>
    Math.abs(x - GATE.x) < GATE.halfX + r && Math.abs(z - GATE.z) < GATE.halfZ + r;
  const occupied =
    w.players.some((p) => inDoor(p.x, p.z, 0.45)) ||
    w.parcels.some((c) => inDoor(c.x, c.z, radius(c) * Math.SQRT2));
  if (pressed) w.gateTime = w.players.length === 1 || dualControl(w) ? 6 : 1.5;
  else if (w.gateTime > 0 && occupied) w.gateTime = Math.max(w.gateTime, 0.25);
  else w.gateTime = Math.max(0, w.gateTime - dt);
}
