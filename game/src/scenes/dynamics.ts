import { dist } from '@parcel-panic/engine';
import { MATCH_DURATION } from '../config/game.js';
import type { StationKind } from '../systems/orders.js';
import type { World } from '../world/types.js';
import { getArena } from './arenas.js';

export function movingPlatform(w: World, time = w.time) {
  const platform = getArena(w.arenaId).platform;
  if (!platform) return null;
  const phase = ((MATCH_DURATION - time) / platform.period) * Math.PI * 2;
  return { ...platform, x: platform.x + Math.sin(phase) * platform.travel };
}

export function carryPlatform(w: World, previousTime: number) {
  const previous = movingPlatform(w, previousTime);
  const current = movingPlatform(w);
  if (!previous || !current) return;
  const dx = current.x - previous.x;
  for (const body of [...w.players, ...w.parcels]) {
    if (
      Math.abs(body.x - previous.x) <= previous.halfX &&
      Math.abs(body.z - previous.z) <= previous.halfZ
    )
      body.x += dx;
  }
}

export function stationFault(w: World): {
  kind: StationKind;
  remaining: number;
  powered: boolean;
} | null {
  const arena = getArena(w.arenaId);
  const schedule = arena.faultCycle;
  if (!schedule) return null;
  const elapsed = MATCH_DURATION - w.time - schedule.start;
  if (elapsed < 0) return null;
  const phase = elapsed % schedule.period;
  if (phase >= schedule.duration) return null;
  return {
    kind: schedule.stations[Math.floor(elapsed / schedule.period) % schedule.stations.length],
    remaining: schedule.duration - phase,
    powered: w.players.some((p) => dist(p, arena.powerPad) <= arena.powerPad.radius),
  };
}
