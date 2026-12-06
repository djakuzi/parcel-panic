import type { ArenaId, MatchResult } from '../../../match/index.js';

export const ARENA_LEVELS: Readonly<Record<ArenaId, number>> = {
  sector07: 1,
  factory: 2,
  reactor: 3,
};
export const ARENA_NAMES: Readonly<Record<ArenaId, string>> = {
  sector07: 'Sunny Warehouse',
  factory: 'Conveyor Factory',
  reactor: 'Reactor Complex',
};
export const ARENAS = Object.keys(ARENA_LEVELS) as ArenaId[];
export type RecordEntry = { score: number; stars: number; shifts: number; wins: number };
export type Profile = {
  version: 1;
  xp: number;
  shifts: number;
  wins: number;
  solo: number;
  duo: number;
  delivered: number;
  express: number;
  team: number;
  complex: number;
  records: Record<ArenaId, RecordEntry>;
};
export type Reward = {
  xp: number;
  level: number;
  unlocked: ArenaId[];
  achievements: string[];
  newRecord: boolean;
};

const LIMIT = 1_000_000_000;
const count = (value: unknown, max = LIMIT) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(max, Math.floor(value)))
    : 0;
const object = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
function normalizeRecord(value: unknown): RecordEntry {
  const r = object(value);
  const shifts = count(r.shifts);
  return {
    score: count(r.score),
    stars: count(r.stars, 3),
    shifts,
    wins: count(r.wins, shifts),
  };
}
export function normalizeProfile(value: unknown): Profile {
  const raw = object(value);
  const p = raw.version === 1 ? raw : {};
  const records = object(p.records);
  const shifts = count(p.shifts);
  const solo = count(p.solo, shifts);
  return {
    version: 1,
    xp: count(p.xp),
    shifts,
    wins: count(p.wins, shifts),
    solo,
    duo: count(p.duo, shifts - solo),
    delivered: count(p.delivered),
    express: count(p.express),
    team: count(p.team),
    complex: count(p.complex),
    records: {
      sector07: normalizeRecord(records.sector07),
      factory: normalizeRecord(records.factory),
      reactor: normalizeRecord(records.reactor),
    },
  };
}

export const levelOf = (xp: number) => 1 + Math.floor(count(xp) / 100);
export function canSelectArena(profile: Profile, id: ArenaId) {
  return levelOf(profile.xp) >= ARENA_LEVELS[id];
}

export function achievements(profile: Profile) {
  return [
    { name: 'Первая победа', description: 'Выиграть смену', earned: profile.wins >= 1 },
    { name: 'Ветеран', description: 'Выиграть 10 смен', earned: profile.wins >= 10 },
    { name: 'Логист', description: 'Доставить 50 грузов', earned: profile.delivered >= 50 },
    { name: 'Экспресс', description: 'Доставить 10 срочных', earned: profile.express >= 10 },
    { name: 'Команда', description: '10 командных доставок', earned: profile.team >= 10 },
    { name: 'Инженер', description: '10 сложных доставок', earned: profile.complex >= 10 },
    {
      name: 'Идеальная смена',
      description: 'Получить 3 звезды',
      earned: ARENAS.some((id) => profile.records[id].stars === 3),
    },
    {
      name: 'Все сектора',
      description: 'Победить на каждой арене',
      earned: ARENAS.every((id) => profile.records[id].wins > 0),
    },
  ];
}

type ShiftRecord = { profile: Profile; reward: Reward };

export function recordShift(profile: Profile, result: MatchResult): ShiftRecord {
  const before = normalizeProfile(profile);
  const next = normalizeProfile(before);
  const delivered = count(result.delivered, 30);
  const stars = result.won ? count(result.stars, 3) : 0;
  const bonus = result.difficulty === 'chaos' ? 30 : result.difficulty === 'normal' ? 15 : 0;
  const xp = delivered * 5 + (result.won ? 50 + stars * 20 + bonus : 0);
  next.xp = count(next.xp + xp);
  next.shifts++;
  next.wins += Number(result.won);
  if (result.mode === 'solo') next.solo++;
  else next.duo++;
  next.delivered += delivered;
  next.express += count(result.expressDelivered, delivered);
  next.team += count(result.teamDelivered, delivered);
  next.complex += count(result.complexDelivered, delivered);
  const record = next.records[result.arenaId];
  const score = count(result.score, 1_000_000);
  const newRecord = score > record.score;
  record.score = Math.max(record.score, score);
  record.stars = Math.max(record.stars, stars);
  record.shifts++;
  record.wins += Number(result.won);
  const normalized = normalizeProfile(next);
  const earnedBefore = achievements(before).filter((a) => a.earned);
  const previous = new Set(earnedBefore.map((a) => a.name));
  const unlocked = ARENAS.filter((id) => !canSelectArena(before, id) && canSelectArena(next, id));
  return {
    profile: normalized,
    reward: {
      xp: normalized.xp - before.xp,
      level: levelOf(normalized.xp),
      unlocked,
      achievements: achievements(normalized)
        .filter((a) => a.earned && !previous.has(a.name))
        .map((a) => a.name),
      newRecord,
    },
  };
}
