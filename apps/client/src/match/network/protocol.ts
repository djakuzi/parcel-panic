import { ARENA_IDS, DIFFICULTIES, EVENTS, KINDS } from '@parcel-panic/game';
import type { PhysicsBody } from '@parcel-panic/engine';
import type { Input } from '@parcel-panic/game';
import type { World } from '@parcel-panic/game';
export const VERSION = 5;
export type Message =
  | { v: 5; type: 'hello'; role: 'host' | 'guest'; token: string }
  | { v: 5; type: 'input'; seq: number; input: Input }
  | { v: 5; type: 'state'; world: World; paused: boolean }
  | { v: 5; type: 'lobby' }
  | { v: 5; type: 'reject' }
  | { v: 5; type: 'ping' | 'pong'; at: number };
const obj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
const int = (n: unknown, min: number, max: number): n is number =>
  num(n, min, max) && Number.isInteger(n);
const body = (v: unknown): v is Record<string, unknown> & PhysicsBody =>
  obj(v) && num(v.x, -20, 20) && num(v.z, -20, 20) && num(v.vx, -40, 40) && num(v.vz, -40, 40);
export function validInput(v: unknown): v is Input {
  return (
    obj(v) &&
    num(v.x, -1, 1) &&
    num(v.z, -1, 1) &&
    ['grab', 'dash', 'stabilize'].every((k) => int(v[k], 0, 1e7))
  );
}
export function validWorld(v: unknown): v is World {
  if (
    !obj(v) ||
    !int(v.tick, 0, 1e6) ||
    !int(v.seed, 0, 4294967295) ||
    !ARENA_IDS.includes(v.arenaId as never) ||
    !DIFFICULTIES.includes(v.difficulty as never) ||
    !EVENTS.includes(v.event as never) ||
    !['running', 'won', 'lost'].includes(v.status as string)
  )
    return false;
  if (
    !Array.isArray(v.players) ||
    v.players.length !== 2 ||
    !v.players.every(
      (p) =>
        body(p) &&
        int(p.held, -1, 1e6) &&
        num(p.energy, 0, 100) &&
        ['grab', 'dash', 'stabilize'].every((k) => int(p[k], 0, 1e7)) &&
        num(p.cooldown, 0, 2) &&
        num(p.facingX, -1, 1) &&
        num(p.facingZ, -1, 1),
    )
  )
    return false;
  if (
    !Array.isArray(v.parcels) ||
    v.parcels.length > 18 ||
    !v.parcels.every(
      (p) =>
        body(p) &&
        int(p.id, 1, 1e6) &&
        KINDS.includes(p.kind as never) &&
        int(p.target, 0, 2) &&
        num(p.heat, 0, 11) &&
        num(p.age, 0, 130) &&
        num(p.work, 0, 1) &&
        num(p.deadline, 0, 60) &&
        num(p.damage, 0, 1) &&
        int(p.carrier, -1, 1) &&
        int(p.assists, 0, 31) &&
        num(p.angle, -Math.PI, Math.PI) &&
        num(p.spin, -10, 10),
    )
  )
    return false;
  return (
    num(v.gateTime, 0, 6) &&
    int(v.score, 0, 1e6) &&
    int(v.delivered, 0, 100) &&
    int(v.expressDelivered, 0, v.delivered) &&
    int(v.teamDelivered, 0, v.delivered) &&
    int(v.complexDelivered, 0, v.delivered) &&
    int(v.quota, 1, 30) &&
    num(v.integrity, 0, 100) &&
    num(v.time, 0, 120) &&
    num(v.eventTime, 0, 30) &&
    num(v.spawn, -1, 10) &&
    int(v.nextId, 1, 1e6) &&
    int(v.combo, 0, 100) &&
    num(v.comboTime, 0, 12) &&
    typeof v.notice === 'string' &&
    v.notice.length <= 180 &&
    num(v.noticeTime, 0, 5)
  );
}
export function decode(raw: unknown): Message | null {
  if (typeof raw !== 'string' || raw.length > 35000) return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!obj(v) || v.v !== VERSION) return null;
  switch (v.type) {
    case 'hello':
      return ['host', 'guest'].includes(v.role as string) &&
        typeof v.token === 'string' &&
        /^[a-f0-9]{32}$/.test(v.token)
        ? (v as Message)
        : null;
    case 'input':
      return int(v.seq, 0, 1e7) && validInput(v.input) ? (v as Message) : null;
    case 'state':
      return validWorld(v.world) && typeof v.paused === 'boolean' ? (v as Message) : null;
    case 'lobby':
    case 'reject':
      return v as Message;
    case 'ping':
    case 'pong':
      return num(v.at, 0, 1e12) ? (v as Message) : null;
    default:
      return null;
  }
}
