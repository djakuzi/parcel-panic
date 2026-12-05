import type { World } from '@parcel-panic/game';
import type { SessionRole, HudSnapshot } from './types.js';

export function projectHud(w: World, role: SessionRole, remotePaused: boolean): HudSnapshot {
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
      ? held.kind === 'magnet' && held.work < 1
        ? 'Магнит · сканер слева'
        : held.kind === 'volatile'
          ? (held.work < 1 ? 'Охладитель справа · ' : 'На отправку · ') +
            Math.round(held.heat * 10) +
            '% нагрев'
          : held.kind === 'heavy'
            ? 'Тяжёлый · E: вдвоём'
            : 'Q: бросить · E: отпустить'
      : 'E: захват · Q: импульс',
    combo: '×' + Math.max(1, w.combo),
    partner:
      w.players.length === 2 ? Math.round(w.players[role === 'guest' ? 0 : 1].energy) + '%' : '',
    task: w.parcels.filter((c) => c.work < 1).length + ' на обработке',
    gate:
      w.gateTime > 0
        ? 'Ворота открыты · ' + Math.ceil(w.gateTime) + ' с'
        : 'Ворота закрыты · наступи на кнопку',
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
