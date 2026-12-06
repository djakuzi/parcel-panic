import { dist } from '@parcel-panic/engine';
import { getArena } from '../scenes/arenas.js';
import { recordOrder, stationHint } from './orders.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function resolveDeliveries(w: World) {
  const { terminals: TERMINALS } = getArena(w.arenaId);
  const remove = new Set<number>();
  for (const c of w.parcels) {
    if (c.heat >= 10) {
      remove.add(c.id);
      w.integrity -= 18;
      w.combo = 0;
      for (const o of w.parcels) {
        const d = dist(c, o);
        if (d > 0.01 && d < 4) {
          o.vx += ((o.x - c.x) / d) * (4 - d) * 2;
          o.vz += ((o.z - c.z) / d) * (4 - d) * 2;
        }
      }
      notice(w, 'Разрыв контейнера −18%');
      continue;
    }
    const terminal = TERMINALS.findIndex((t) => dist(t, c) < 1.35);
    if (terminal >= 0 && !w.players.some((p) => p.held === c.id) && Math.hypot(c.vx, c.vz) < 2.5) {
      if (terminal === c.target && c.work < 1) {
        notice(w, stationHint(c, w));
        continue;
      }
      remove.add(c.id);
      if (terminal === c.target) {
        w.delivered++;
        w.combo++;
        w.comboTime = 12;
        w.score += 100 + Math.min(w.combo - 1, 5) * 25 + (c.kind === 'heavy' ? 50 : 0);
        const bonus =
          (c.assists & 1 ? 60 : 0) +
          (c.assists & 2 ? 100 : 0) +
          (c.assists & 4 ? 80 : 0) +
          (c.assists & 8 ? 120 : 0) +
          (c.assists & 16 ? 120 : 0) +
          recordOrder(w, c) +
          (c.kind === 'magnet' || c.kind === 'volatile' ? 40 : 0);
        w.score += bonus;
        notice(w, bonus ? `Отличная работа! ×${w.combo} +${bonus} бонус` : `Доставка! ×${w.combo}`);
      } else {
        w.integrity -= 12;
        w.combo = 0;
        notice(w, 'Ошибка сортировки −12%');
      }
    }
  }
  w.parcels = w.parcels.filter((c) => !remove.has(c.id));
  for (const p of w.players) if (remove.has(p.held)) p.held = -1;
}
