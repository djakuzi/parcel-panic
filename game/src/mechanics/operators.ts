import { dist } from '@parcel-panic/engine';
import type { Kind } from '../config/game.js';
import type { Player } from '../entities/player.js';
import type { World } from '../world/types.js';
import { getArena } from '../scenes/arenas.js';
import { clearCarryPath } from '../scenes/visibility.js';

export type OperatorRole = 'universal' | 'logistics' | 'engineer';

export function operatorRole(w: World, index: number): OperatorRole {
  return w.players.length === 1 ? 'universal' : index === 0 ? 'logistics' : 'engineer';
}

export function operatorSpeed(w: World, index: number, kind?: Kind, team = false): number {
  if (kind === 'heavy') return team ? 4.6 : w.players.length === 2 ? 2 : 3.4;
  const logistics = operatorRole(w, index) === 'logistics';
  return kind ? (logistics ? 5.6 : 5) : logistics ? 7 : 6.4;
}

export function engineerPowered(w: World): boolean {
  const engineer = w.players[1];
  const pad = getArena(w.arenaId).powerPad;
  return !!engineer && engineer.held < 0 && dist(engineer, pad) <= pad.radius;
}

export function canRechargePartner(w: World, p: Player): boolean {
  if (w.players.length !== 2 || w.players[1] !== p || p.held >= 0 || p.energy < 20) return false;
  const partner = w.players[0];
  return partner.energy <= 70 && dist(p, partner) <= 2.8 && clearCarryPath(w, p, partner);
}

export function priorityKind(w: World): 'heavy' | 'fragile' | 'reactor' {
  const kinds = { sector07: 'heavy', factory: 'fragile', reactor: 'reactor' } as const;
  return kinds[w.arenaId];
}
