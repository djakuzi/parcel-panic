import { bound, solveContact } from '@parcel-panic/engine';
import { mass, radius } from '../entities/parcel.js';
import { BOUNDS } from '../scenes/sector07.js';
import type { World } from '../world/types.js';

const robot = { radius: 0.45 };
const shape = (r: number) => ({ halfX: r, halfZ: r });

export function resolveCollisions(w: World) {
  // Revisit contact chains: a correction against one crate may create a new contact.
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < w.parcels.length; i++) {
      const a = w.parcels[i],
        sa = shape(radius(a));
      for (let j = i + 1; j < w.parcels.length; j++) {
        const b = w.parcels[j];
        solveContact(
          a,
          sa,
          1 / mass(a),
          b,
          shape(radius(b)),
          1 / mass(b),
          a.kind === 'slippery' || b.kind === 'slippery' ? 0.25 : 0.08,
        );
      }
      for (const p of w.players) {
        solveContact(p, robot, 0.5, a, sa, 1 / mass(a));
      }
      bound(a, radius(a), BOUNDS);
    }
    if (w.players.length === 2) solveContact(w.players[0], robot, 0.5, w.players[1], robot, 0.5);
    for (const p of w.players) bound(p, robot.radius, BOUNDS);
  }
}
