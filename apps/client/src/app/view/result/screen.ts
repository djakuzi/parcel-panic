import { btn } from '../../shared/components/panel.js';
import type { SessionRole } from '../../domain/session/types.js';
import type { World } from '../../../game/world/types.js';

export function resultScreen(world: World, role: SessionRole, best: number): string {
  const won = world.status === 'won';
  return `<p class="eyebrow">${won ? 'SHIFT COMPLETE' : 'SHIFT FAILED'}</p><h2>${won ? 'Смена выполнена' : 'Станция не справилась'}</h2><div class="statline"><span>${world.delivered}/${world.quota} грузов</span><span>${world.score} очков</span></div><p>Целостность станции: ${Math.round(world.integrity)}%. Личный рекорд: ${best}.</p><div class="actions">${role !== 'guest' ? btn('retry', role === 'solo' ? 'Новая смена' : 'Вернуться в лобби', 'RETRY', 'primary') : ''}${btn('exit', 'Главное меню', '', 'secondary')}</div>`;
}
