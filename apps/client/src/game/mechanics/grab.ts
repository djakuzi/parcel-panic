import { dist } from '../../engine/physics/collision.js';
import type { Player, Input } from '../entities/player.js';
import type { World } from '../world/types.js';

export function applyGrab(w: World, p: Player, input: Input) {
  if (input.grab !== p.grab) {
    p.grab = input.grab;
    if (p.held >= 0) p.held = -1;
    else {
      let best = 2.1;
      for (const c of w.parcels) {
        const d = dist(p, c);
        if (d < best && (c.kind === 'heavy' || !w.players.some((other) => other.held === c.id))) {
          best = d;
          p.held = c.id;
        }
      }
    }
  }
}
