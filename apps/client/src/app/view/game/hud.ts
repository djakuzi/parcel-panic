import { $ } from '../../../core/dom/index.js';
import type { World } from '../../../game/world/types.js';
import type { SessionRole } from '../../domain/session/types.js';

export function setHudVisible(visible: boolean) {
  $('hud').hidden = !visible;
}

export function updateHud(w: World, role: SessionRole, remotePaused: boolean) {
  $('quota').textContent = `${w.delivered}/${w.quota}`;
  $('integrity').textContent = `${Math.round(w.integrity)}%`;
  $('score').textContent = String(w.score).padStart(4, '0');
  const time = Math.ceil(w.time);
  $('time').textContent =
    `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
  const p = w.players[role === 'guest' ? 1 : 0];
  $('quota-bar').style.width = `${(w.delivered / w.quota) * 100}%`;
  $('integrity-bar').style.width = `${w.integrity}%`;
  $('energy-bar').style.width = `${p.energy}%`;
  $('player-id').textContent = role === 'guest' ? '02' : '01';
  const held = w.parcels.find((c) => c.id === p.held);
  $('held').textContent = held
    ? `ГРУЗ #${held.id}${held.kind === 'volatile' ? ` / НАГРЕВ ${Math.round(held.heat * 10)}%` : ''}`
    : 'МАНИПУЛЯТОР СВОБОДЕН';
  $('notice').textContent = w.noticeTime > 0 ? w.notice : '';
  $('event').textContent = remotePaused
    ? 'ПАУЗА ХОСТА'
    : {
        calm: 'СТАБИЛЬНАЯ ЗОНА',
        wind: 'ГРАВИТАЦИОННЫЙ СКВОЗНЯК',
        blackout: 'ЭНЕРГОСЕТЬ НЕСТАБИЛЬНА',
        surge: 'МАГНИТНЫЙ ШТОРМ',
      }[w.event];
}
