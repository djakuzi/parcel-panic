import { btn } from '../shared/components/panel.js';
import type { SessionRole } from '../domain/session/types.js';

export function pauseScreen(role: SessionRole): string {
  return `<p class="eyebrow">Shift suspended</p><h2>Пауза</h2><p>${role === 'guest' ? 'Ваш оператор остановлен; смена хоста продолжается.' : 'Игровое время остановлено.'}</p><div class="actions">${btn('resume', 'Продолжить', 'ESC', 'primary')}${btn('settings', 'Настройки')}${btn('help', 'Инструктаж')}${btn('exit', 'Завершить смену', '', 'secondary')}</div>`;
}

export function disconnectScreen(): string {
  return `<p class="eyebrow">Connection interrupted</p><h2>Связь потеряна</h2><p>Смена приостановлена. Ожидаем того же напарника до 30 секунд. Не перезагружайте страницу.</p><div class="err" id="err"></div><div class="actions">${btn('exit', 'Вернуться в меню', '', 'secondary')}</div>`;
}

export function fatalScreen(): string {
  return '<p class="eyebrow">Hardware error</p><h2>Не удалось запустить игру</h2><p id="fatal"></p>';
}
