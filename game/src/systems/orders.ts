import type { Kind } from '../config/game.js';
import type { Parcel } from '../entities/parcel.js';
import type { World } from '../world/types.js';
import { notice } from '../world/helpers.js';

export type StationKind = 'magnet' | 'volatile' | 'packer';
export function initialWork(kind: Kind): number {
  return ['magnet', 'volatile', 'reactor', 'fragile'].includes(kind) ? 0 : 1;
}
export function nextStation(c: Parcel): StationKind | null {
  if (c.work >= 1) return null;
  if (c.kind === 'reactor') return c.work < 0.5 ? 'magnet' : 'volatile';
  if (c.kind === 'fragile') return 'packer';
  if (c.kind === 'magnet' || c.kind === 'volatile') return c.kind;
  return null;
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
  }
  if (c.assists !== 0 && w.players.length === 2) {
    w.teamDelivered++;
    if (w.teamDelivered === 2) bonus += 150;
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
export function stationHint(c: Parcel): string {
  const station = nextStation(c);
  return station === 'magnet'
    ? 'Сначала сканер слева!'
    : station === 'volatile'
      ? 'Сначала охладитель справа!'
      : station === 'packer'
        ? 'Сначала упаковщик в центре!'
        : 'На отправку!';
}
export function damageFragile(w: World, c: Parcel, impulse: number) {
  if (c.kind !== 'fragile' || c.work >= 1 || impulse <= 3.8 || c.damage >= 1) return;
  const before = c.damage;
  c.damage = Math.min(1, c.damage + (impulse - 3.8) * 0.055);
  if (Math.floor(before * 4) < Math.floor(c.damage * 4))
    notice(w, 'Хрупкий груз повреждён — бонус снижен');
}
