import { btn } from '../../shared/components/panel.js';
import { difficultyField } from '../../features/matchSetup/difficulty.js';
import type { SessionRole } from '../../domain/session/types.js';
import { $ } from '../../../core/dom/index.js';

export function lobbyScreen(role: SessionRole, code: string, connected: boolean): string {
  return `<p class="eyebrow">${role === 'host' ? 'HOST' : 'GUEST'} / P2P</p><h2>Шлюз связи</h2><div class="code">${code}</div><p id="room-info">${connected ? 'Напарник подключён.' : 'Поиск напарника через публичные ретрансляторы…'}</p><div class="err" id="err"></div>${role === 'host' ? difficultyField() : ''}<div class="actions">${btn('copy', 'Копировать ссылку', 'INVITE')}${role === 'host' ? btn('launch', 'Начать смену', 'CO-OP', 'primary') : ''}${btn('back', 'Покинуть комнату', '', 'secondary')}</div>`;
}

export function setLaunchEnabled(enabled: boolean) {
  const launch = $<HTMLButtonElement>('launch');
  if (launch) launch.disabled = !enabled;
}

export function setRoomInfo(message: string) {
  const info = $('room-info');
  if (info) info.textContent = message;
}
