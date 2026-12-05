import { dist } from '@parcel-panic/engine';
import { STATIONS } from '../scenes/sector07.js';
import { notice } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function updateProcessing(w: World, dt: number) {
  for (const c of w.parcels) {
    const station = STATIONS.find((s) => s.kind === c.kind);
    if (!station || dist(c, station) > station.radius || Math.hypot(c.vx, c.vz) > 2.5) continue;
    if (c.kind === 'volatile') c.heat = Math.max(0, c.heat - 8 * dt);
    if (c.work >= 1) continue;
    c.work = Math.min(1, c.work + dt / 0.8);
    if (c.work === 1)
      notice(w, c.kind === 'magnet' ? 'Сканирование завершено!' : 'Груз охлаждён — на отправку!');
  }
}
