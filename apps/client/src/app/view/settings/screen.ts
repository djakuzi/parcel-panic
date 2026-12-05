import { btn } from '../../shared/components/panel.js';
import type { Settings } from '../../stores/preferences.js';
import { $ } from '../../../core/dom/index.js';

export function settingsScreen(): string {
  return `<p class="eyebrow">Operator configuration</p><h2>Настройки</h2><label>Масштаб рендеринга<select id="quality"><option value="1">Экономичный</option><option value="1.5">Сбалансированный</option><option value="2">Высокий</option></select></label><label>Звуки интерфейса и событий<input id="sound" type="checkbox"></label><p>Управление: WASD / стрелки, E, Q, SPACE, ESC. Переназначение клавиш пока не поддерживается.</p><div class="actions">${btn('back', 'Сохранить и вернуться', '', 'primary')}</div>`;
}

export function bindSettings(settings: Settings, onSave: (next: Settings) => void) {
  const q = $<HTMLSelectElement>('quality'),
    s = $<HTMLInputElement>('sound');
  q.value = String(settings.quality);
  s.checked = settings.sound;
  const save = () => onSave({ quality: Number(q.value), sound: s.checked });
  q.onchange = save;
  s.onchange = save;
  return save;
}
