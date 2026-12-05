import { dist } from '@parcel-panic/engine';
import type { Player, Input } from '../entities/player.js';
import { PROCESSOR } from '../scenes/sector07.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function applyStabilize(w: World, p: Player, input: Input) {
  if (input.stabilize !== p.stabilize) {
    p.stabilize = input.stabilize;
    if (p.energy >= 20) {
      p.energy -= 20;
      let processed = false;
      for (const c of w.parcels)
        if (dist(p, c) < 3.2) {
          c.heat = Math.max(0, c.heat - 6);
          c.vx *= 0.2;
          c.vz *= 0.2;
          if (c.kind === 'sealed' && !c.processed && dist(c, PROCESSOR) < PROCESSOR.radius) {
            c.processed = true;
            processed = true;
          }
        }
      notice(w, processed ? 'Сканирование готово! Доставьте груз' : 'Стабилизирующий импульс');
    }
  }
}
