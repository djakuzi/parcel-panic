import { dist } from '../../engine/physics/collision.js';
import type { Player, Input } from '../entities/player.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function applyStabilize(w: World, p: Player, input: Input) {
  if (input.stabilize !== p.stabilize) {
    p.stabilize = input.stabilize;
    if (p.energy >= 20) {
      p.energy -= 20;
      for (const c of w.parcels)
        if (dist(p, c) < 3.2) {
          c.heat = Math.max(0, c.heat - 6);
          c.vx *= 0.2;
          c.vz *= 0.2;
        }
      notice(w, 'Стабилизирующий импульс');
    }
  }
}
