import { dist } from '@parcel-panic/engine';
import { getArena } from '../scenes/arenas.js';
import { stationFault } from '../scenes/dynamics.js';
import { dualControl } from '../scenes/interactions.js';
import { engineerPowered } from '../mechanics/operators.js';
import { notice } from '../world/helpers.js';
import { completedStages, nextStation, productionRoute, stationHint } from './orders.js';
import type { World } from '../world/types.js';

export function updateProcessing(w: World, dt: number) {
  const { stations: STATIONS, packer: PACKER, powerPad: POWER_PAD } = getArena(w.arenaId);
  const fault = stationFault(w);
  const engineer = engineerPowered(w);
  const synchronized = dualControl(w);
  for (const c of w.parcels) {
    const needed = nextStation(c, w);
    const station = needed === 'packer' ? PACKER : STATIONS.find((s) => s.kind === needed);
    // Cooling remains available after processing volatile cargo.
    if (
      c.kind === 'volatile' &&
      (fault?.kind !== 'volatile' || fault.powered) &&
      dist(c, STATIONS[1]) <= STATIONS[1].radius &&
      Math.hypot(c.vx, c.vz) <= 2.5
    )
      c.heat = Math.max(0, c.heat - 8 * dt);
    if (!station || dist(c, station) > station.radius || Math.hypot(c.vx, c.vz) > 2.5) continue;
    if (fault && fault.kind === needed && !fault.powered) continue;
    const reactor = c.kind === 'reactor';
    const reactorBoost =
      reactor &&
      w.players.length === 2 &&
      w.players.some(
        (p, i) =>
          p.held !== c.id &&
          dist(p, POWER_PAD) <= POWER_PAD.radius &&
          dist(w.players[1 - i], c) <= 3.2,
      );
    const nearby = dist(w.players[0], c) <= 3.2;
    const engineeringBoost = engineer && w.players[0].held !== c.id && nearby;
    const boost = reactorBoost || engineeringBoost || synchronized;
    const stages = productionRoute(c, w).length;
    const limit = (completedStages(c, w) + 1) / stages;
    const previous = c.work;
    const base = needed === 'packer' ? 1.1 : 0.8;
    const reactorStage = reactor && needed !== 'packer';
    const duration = reactorStage ? (boost ? 0.65 : 1.8) : boost ? base * 0.6 : base;
    c.work = Math.min(limit, c.work + dt / stages / duration);
    if (boost && !(c.assists & 16) && c.work === limit) {
      c.assists |= 16;
      const next = limit < 1 ? ' ' + stationHint(c, w) : '';
      notice(w, 'Питание от напарника! +120 при доставке.' + next);
    } else if (previous < limit && c.work === limit) {
      notice(
        w,
        limit < 1
          ? 'Этап завершён. ' + stationHint(c, w)
          : needed === 'packer'
            ? 'Упаковано — на отправку!'
            : needed === 'magnet'
              ? 'Сканирование завершено!'
              : 'Груз охлаждён — на отправку!',
      );
    }
  }
}
