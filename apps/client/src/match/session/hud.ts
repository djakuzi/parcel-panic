import type { World } from '@parcel-panic/game';
import type { SessionRole, HudSnapshot } from './types.js';

export function projectHud(w: World, role: SessionRole, remotePaused: boolean): HudSnapshot {
  const time = Math.ceil(w.time);
  const p = w.players[role === 'guest' ? 1 : 0];
  const held = w.parcels.find((c) => c.id === p.held);
  const pending = w.parcels.filter((c) => c.kind === 'sealed' && !c.processed).length;
  const ready = w.players.filter((p) => p.held >= 0).length;
  return {
    quota: `${w.delivered}/${w.quota}`,
    integrity: `${Math.round(w.integrity)}%`,
    score: String(w.score).padStart(4, '0'),
    time: `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`,
    quotaWidth: `${(w.delivered / w.quota) * 100}%`,
    integrityWidth: `${w.integrity}%`,
    energyWidth: `${p.energy}%`,
    playerId: role === 'guest' ? '02' : '01',
    task: pending ? `Сканер: ${pending} запечатанных` : 'Все грузы готовы к отправке',
    team: w.players.length === 2 ? `Команда: ${ready}/2 несут груз` : 'Смена в одиночку',
    combo: `×${Math.max(1, w.combo)}`,
    held: held
      ? `Груз #${held.id}${held.kind === 'sealed' ? (held.processed ? ' · готов' : ' · на сканер') : held.kind === 'volatile' ? ` · нагрев ${Math.round(held.heat * 10)}%` : ''}`
      : 'Свободные руки · E — взять',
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
