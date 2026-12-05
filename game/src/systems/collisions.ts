import { bound, collide, collideBoxes, collideCircleBox } from '@parcel-panic/engine';
import { mass, radius } from '../entities/parcel.js';
import { BOUNDS, DIVIDERS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';

const half = (r: number) => ({ x: r, z: r });

export function resolveCollisions(w: World) {
  // Multiple deterministic contact passes keep packed cargo and wall contacts stable.
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < w.parcels.length; i++) {
      const a = w.parcels[i];
      for (let j = i + 1; j < w.parcels.length; j++) {
        const b = w.parcels[j];
        collideBoxes(a, b, half(radius(a)), half(radius(b)), 1 / mass(a), 1 / mass(b));
      }
      for (const p of w.players) {
        if (p.held !== a.id) collideCircleBox(p, a, 0.45, half(radius(a)), 1 / 1.6, 1 / mass(a));
      }
    }
    if (w.players.length === 2) collide(w.players[0], w.players[1], 0.45, 0.45, 1.6, 1.6);
    for (const wall of DIVIDERS) {
      const body = { x: wall.x, z: wall.z, vx: 0, vz: 0 };
      const shape = { x: wall.halfX, z: wall.halfZ };
      for (const p of w.players) collideCircleBox(p, body, 0.45, shape, 1, 0);
      for (const c of w.parcels) collideBoxes(c, body, half(radius(c)), shape, 1 / mass(c), 0);
    }
    for (const p of w.players) bound(p, 0.45, BOUNDS);
    for (const c of w.parcels) bound(c, radius(c), BOUNDS);
  }
  for (const body of [...w.players, ...w.parcels]) {
    const speed = Math.hypot(body.vx, body.vz);
    if (speed > 20) {
      body.vx *= 20 / speed;
      body.vz *= 20 / speed;
    }
  }
}
