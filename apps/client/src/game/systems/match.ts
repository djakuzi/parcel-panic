import { EVENTS } from '../../config/configs/game.js';
import { clamp, notice, random } from '../world/helpers.js';
import type { World } from '../world/types.js';

export function updateMatchTime(w: World, dt: number) {
  w.tick++;
  w.time = Math.max(0, w.time - dt);
  w.noticeTime = Math.max(0, w.noticeTime - dt);
  w.comboTime = Math.max(0, w.comboTime - dt);
  if (!w.comboTime) w.combo = 0;
  w.eventTime -= dt;
  if (w.eventTime <= 0) {
    w.event = w.event === 'calm' ? EVENTS[1 + Math.floor(random(w) * 3)] : 'calm';
    w.eventTime = w.event === 'calm' ? 12 + random(w) * 8 : 8;
    notice(
      w,
      {
        calm: 'Стабильная зона',
        wind: 'Гравитационный сквозняк!',
        blackout: 'Энергосеть нестабильна!',
        surge: 'Магнитный шторм!',
      }[w.event],
    );
  }
}

export function resolveMatch(w: World) {
  w.integrity = clamp(w.integrity, 0, 100);
  if (w.integrity <= 0) w.status = 'lost';
  else if (w.delivered >= w.quota) w.status = 'won';
  else if (w.time <= 0) w.status = 'lost';
}
