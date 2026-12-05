import { $ } from '../../../core/dom/index.js';
import { DIFFICULTIES, type Difficulty } from '../../../config/configs/game.js';

export function difficultyField() {
  return `<label>Уровень сложности<select id="difficulty"><option value="rookie">Стажёр / 6 грузов</option><option value="normal">Оператор / 9 грузов</option><option value="chaos">Катастрофа / 12 грузов</option></select></label>`;
}

export function bindDifficulty(difficulty: Difficulty, onChange: (next: Difficulty) => void) {
  const el = $<HTMLSelectElement>('difficulty');
  if (el) {
    el.value = difficulty;
    el.onchange = () => {
      if (DIFFICULTIES.includes(el.value as Difficulty)) onChange(el.value as Difficulty);
    };
  }
}
