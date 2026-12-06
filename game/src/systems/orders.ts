import type { Kind, StationKind } from '../config/game.js';
import type { Parcel } from '../entities/parcel.js';
import type { World } from '../world/types.js';
import { notice } from '../world/helpers.js';
import { priorityKind } from '../mechanics/operators.js';
import { dispatchWindow } from '../scenes/interactions.js';

export type { StationKind } from '../config/game.js';
export function initialWork(kind: Kind): number {
  return ['magnet', 'volatile', 'reactor', 'fragile'].includes(kind) ? 0 : 1;
}
const routes: Record<Kind, readonly StationKind[]> = {
  standard: [],
  heavy: [],
  slippery: [],
  magnet: ['magnet'],
  volatile: ['volatile'],
  reactor: ['magnet', 'volatile'],
  fragile: ['packer'],
};
const priorityRoutes: Readonly<Record<'heavy' | 'fragile' | 'reactor', readonly StationKind[]>> = {
  heavy: ['packer'],
  fragile: ['magnet', 'packer'],
  reactor: ['magnet', 'volatile', 'packer'],
};

export function isPriorityOrder(c: Parcel, w?: World): boolean {
  return (
    !!w &&
    w.players.length === 2 &&
    c.id >= 7 &&
    c.id % 4 === 3 &&
    c.deadline > 0 &&
    c.kind === priorityKind(w)
  );
}

/** The route stays fixed after expiration. No additional snapshot fields. */
export function productionRoute(c: Parcel, w?: World): readonly StationKind[] {
  if (w && isPriorityOrder(c, w)) return priorityRoutes[priorityKind(w)];
  return routes[c.kind];
}

export function completedStages(c: Parcel, w?: World): number {
  const route = productionRoute(c, w);
  let completed = 0;
  while (completed < route.length && c.work >= (completed + 1) / route.length) completed++;
  return completed;
}

export function nextStation(c: Parcel, w?: World): StationKind | null {
  return productionRoute(c, w)[completedStages(c, w)] ?? null;
}

/** Held priority first; otherwise the earliest live deadline, then expired jobs. */
export function focusPriority(w: World, playerIndex: number): Parcel | undefined {
  let best: Parcel | undefined;
  for (const c of w.parcels) {
    if (!isPriorityOrder(c, w)) continue;
    if (c.id === w.players[playerIndex]?.held) return c;
    if (!best) best = c;
    else if (isExpress(c)) {
      if (!isExpress(best) || c.deadline - c.age < best.deadline - best.age) best = c;
    } else if (!isExpress(best) && c.id < best.id) best = c;
  }
  return best;
}
export function isExpress(c: Parcel): boolean {
  return c.deadline > 0 && c.age < c.deadline;
}
export function recordOrder(w: World, c: Parcel): number {
  let bonus = 0;
  if (isExpress(c)) {
    w.expressDelivered++;
    bonus += 90;
    if (w.expressDelivered === 2) bonus += 150;
    if (isPriorityOrder(c, w) && c.assists !== 0) bonus += 120;
  }
  if (c.assists !== 0 && w.players.length === 2) {
    w.teamDelivered++;
    if (w.teamDelivered === 2) bonus += 150;
    if (dispatchWindow(w) > 0) bonus += 80;
  }
  if (c.kind === 'reactor' || c.kind === 'fragile') {
    w.complexDelivered++;
    bonus += c.kind === 'reactor' ? 100 : Math.round(80 * (1 - c.damage));
  }
  return bonus;
}
export function shiftStars(w: World): number {
  if (w.status !== 'won') return 0;
  const second = w.integrity >= 70;
  const contracts =
    w.expressDelivered >= 2 &&
    (w.players.length === 2 ? w.teamDelivered >= 2 : w.complexDelivered >= 2);
  return 1 + Number(second) + Number(second && contracts);
}
export function stationHint(c: Parcel, w?: World): string {
  const station = nextStation(c, w);
  return station === 'magnet'
    ? 'Сначала сканер!'
    : station === 'volatile'
      ? 'Сначала охладитель!'
      : station === 'packer'
        ? 'Сначала упаковщик!'
        : 'На отправку!';
}
export function damageFragile(w: World, c: Parcel, impulse: number) {
  if (c.kind !== 'fragile' || c.work >= 1 || impulse <= 3.8 || c.damage >= 1) return;
  const before = c.damage;
  c.damage = Math.min(1, c.damage + (impulse - 3.8) * 0.055);
  if (Math.floor(before * 4) < Math.floor(c.damage * 4))
    notice(w, 'Хрупкий груз повреждён — бонус снижен');
}
