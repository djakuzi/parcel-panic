import { bound, collide } from '../../engine/physics/collision.js';
import { mass, radius } from '../entities/parcel.js';
import { BOUNDS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';

export function resolveCollisions(w: World) {
  for (let i = 0; i < w.parcels.length; i++) {
    const a = w.parcels[i];
    for (let j = i + 1; j < w.parcels.length; j++) {
      const b = w.parcels[j];
      collide(a, b, radius(a), radius(b), mass(a), mass(b));
    }
    for (const p of w.players) if (p.held !== a.id) collide(p, a, 0.42, radius(a), 1.6, mass(a));
    bound(a, radius(a), BOUNDS);
  }
  if (w.players.length === 2) collide(w.players[0], w.players[1], 0.45, 0.45, 1, 1);
}
