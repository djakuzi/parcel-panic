import { dist } from '@parcel-panic/engine';
import { MATCH_DURATION } from '../config/game.js';
import type { World } from '../world/types.js';
import { getArena } from './arenas.js';

type Point = { x: number; z: number };

export function controlActive(w: World): boolean {
  const pad = getArena(w.arenaId).controlPad;
  return (
    !!pad &&
    w.players.length === 2 &&
    w.players.some((p) => p.held < 0 && dist(p, pad) <= pad.radius)
  );
}

export function flowMultiplier(w: World): number {
  if (!controlActive(w)) return 1;
  return w.arenaId === 'factory' ? -1 : w.arenaId === 'reactor' ? 0 : 1;
}

/** Different free operators must occupy the two existing control points. */
export function dualControl(w: World): boolean {
  if (w.players.length !== 2) return false;
  const { switchPad, powerPad } = getArena(w.arenaId);
  return w.players.some(
    (p, i) =>
      p.held < 0 &&
      w.players[1 - i].held < 0 &&
      dist(p, switchPad) <= switchPad.radius &&
      dist(w.players[1 - i], powerPad) <= powerPad.radius,
  );
}

export function inHandoff(w: World, p: Point): boolean {
  const pad = getArena(w.arenaId).handoffPad;
  return w.players.length === 2 && dist(p, pad) <= pad.radius;
}

/** A deterministic 10-second delivery bonus window every 40 seconds. */
export function dispatchWindow(w: World): number {
  if (w.players.length !== 2 || w.status !== 'running') return 0;
  const phase = (MATCH_DURATION - w.time) % 40;
  return phase >= 20 && phase < 30 ? 30 - phase : 0;
}
