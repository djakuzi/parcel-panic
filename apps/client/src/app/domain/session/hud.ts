import type { World } from '../../../game/world/types.js';
import type { SessionRole } from './types.js';

export function projectHud(w: World, role: SessionRole, remotePaused: boolean) {
  const time = Math.ceil(w.time);
  const p = w.players[role === 'guest' ? 1 : 0];
  const held = w.parcels.find((c) => c.id === p.held);
  return {
    quota: `${w.delivered}/${w.quota}`,
    integrity: `${Math.round(w.integrity)}%`,
    score: String(w.score).padStart(4, '0'),
    time: `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`,
    quotaWidth: `${(w.delivered / w.quota) * 100}%`,
    integrityWidth: `${w.integrity}%`,
    energyWidth: `${p.energy}%`,
    playerId: role === 'guest' ? '02' : '01',
    held: held
      ? `ГРУЗ #${held.id}${held.kind === 'volatile' ? ` / НАГРЕВ ${Math.round(held.heat * 10)}%` : ''}`
      : 'МАНИПУЛЯТОР СВОБОДЕН',
    notice: w.noticeTime > 0 ? w.notice : '',
    event: remotePaused
      ? 'ПАУЗА ХОСТА'
      : {
          calm: 'СТАБИЛЬНАЯ ЗОНА',
          wind: 'ГРАВИТАЦИОННЫЙ СКВОЗНЯК',
          blackout: 'ЭНЕРГОСЕТЬ НЕСТАБИЛЬНА',
          surge: 'МАГНИТНЫЙ ШТОРМ',
        }[w.event],
  };
}

export type HudSnapshot = ReturnType<typeof projectHud>;
