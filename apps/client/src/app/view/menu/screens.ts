import { btn } from '../../shared/components/panel.js';
import { difficultyField } from '../../features/matchSetup/difficulty.js';
import { $ } from '../../../core/dom/index.js';

export function homeScreen(best: number): string {
  return `<p class="eyebrow">Служба аномальной логистики / 07</p><h1>Parcel<br><em>Panic</em></h1><p>Неправильные посылки. Правильные адреса. Две минуты до закрытия смены.</p><div class="actions">${btn('solo', 'Одиночная смена', '01 / SOLO', 'primary')}${btn('multi', 'Кооператив', '02 / P2P')}${btn('help', 'Инструктаж', '03 / MANUAL')}${btn('settings', 'Настройки', '04 / CONFIG', 'secondary')}</div><p class="hint">Личный рекорд: ${best} очков · управление с клавиатуры</p>`;
}

export function soloScreen(): string {
  return `<p class="eyebrow">Назначение смены</p><h2>Один оператор</h2><p>Доставляйте грузы в терминалы их цвета. Не дайте станции развалиться.</p>${difficultyField()}<div class="actions">${btn('start', 'Начать смену', '120 SEC', 'primary')}${btn('back', 'Назад', '', 'secondary')}</div>`;
}

export function multiScreen(): string {
  return `<p class="eyebrow">WebRTC / P2P</p><h2>Два оператора</h2><p>Создайте закрытую комнату или введите код напарника. Не требуется игровой сервер; доступность зависит от сети.</p><div class="actions">${btn('create', 'Создать комнату', 'HOST', 'primary')}</div><label>Код комнаты<input id="room-input" autocomplete="off" spellcheck="false" placeholder="24 символа" maxlength="24"></label><div class="err" id="err"></div><div class="actions">${btn('join', 'Подключиться', 'GUEST')}${btn('back', 'Назад', '', 'secondary')}</div>`;
}

export function helpScreen(): string {
  return `<p class="eyebrow">Field manual / 07</p><h2>Инструктаж оператора</h2><p>Цвет корпуса определяет терминал. Подойдите к грузу, нажмите E, тащите его в цветовую зону и нажмите E снова. Отпущенный груз должен остановиться внутри терминала.</p><div class="legend"><div><b>WASD / стрелки</b> — движение относительно экрана</div><div><b>E</b> — захват ближайшего груза / отпускание</div><div><b>SPACE</b> — рывок, расход 24 энергии</div><div><b>Q</b> — импульс: охлаждает и тормозит грузы рядом</div><div><b>Обычный</b> — базовый контейнер</div><div><b>Тяжёлый</b> — тёмные скобы, медленный, бонус +50; два оператора могут тянуть вместе</div><div><b>Магнитный</b> — сине-красный магнит притягивает соседние грузы</div><div><b>Летучий</b> — красная лампа, перегрев при захвате; охлаждайте Q</div><div><b>Скользкий</b> — белая полоса, долго движется по инерции</div><div><b>Ошибки</b> — неверный адрес, разрыв и переполнение повреждают станцию. Серии доставок повышают очки.</div></div><div class="actions">${btn('back', 'Назад', '', 'primary')}</div>`;
}

export function readRoomCode(): string {
  return $<HTMLInputElement>('room-input').value.trim().toLowerCase();
}
