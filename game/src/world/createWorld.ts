import { MATCH_DURATION, QUOTAS, type Difficulty } from '../config/game.js';
import { getArena, type ArenaId } from '../scenes/arenas.js';
import { spawnParcel } from '../systems/spawn.js';
import type { World } from './types.js';

export function createWorld(
  count: 1 | 2,
  difficulty: Difficulty = 'normal',
  seed = Date.now() >>> 0,
  arenaId: ArenaId = 'sector07',
): World {
  const arena = getArena(arenaId);
  const w: World = {
    arenaId,
    tick: 0,
    gateTime: 0,
    seed: seed >>> 0,
    difficulty,
    players: Array.from({ length: count }, (_, i) => ({
      ...arena.starts[i ? 1 : 0],
      vx: 0,
      vz: 0,
      held: -1,
      energy: 100,
      grab: 0,
      dash: 0,
      stabilize: 0,
      cooldown: 0,
      facingX: 0,
      facingZ: -1,
    })),
    parcels: [],
    score: 0,
    delivered: 0,
    expressDelivered: 0,
    teamDelivered: 0,
    complexDelivered: 0,
    quota: QUOTAS[difficulty] + (count === 2 ? 4 : 0),
    integrity: 100,
    time: MATCH_DURATION,
    event: 'calm',
    eventTime: 16,
    spawn: 2,
    nextId: 1,
    combo: 0,
    comboTime: 0,
    status: 'running',
    notice: arena.name + '! Сканируйте, охлаждайте, доставляйте!',
    noticeTime: 4,
  };
  for (let i = 0; i < 4; i++)
    spawnParcel(w, i === 0 ? 'standard' : i === 1 ? 'heavy' : i === 2 ? 'magnet' : 'volatile');
  return w;
}
