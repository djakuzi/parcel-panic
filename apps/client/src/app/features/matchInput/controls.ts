import { KeyboardInput } from '../../../core/input/keyboard.js';
import type { View } from '../../domain/session/types.js';

export type MatchAction = 'grab' | 'dash' | 'stabilize';

export function createMatchControls(
  getView: () => View,
  isSolo: () => boolean,
  pause: () => void,
  resume: () => void,
  onAction: (action: MatchAction) => void,
) {
  const movement = () => {
    const sx =
        Number(keyboard.has('KeyD') || keyboard.has('ArrowRight')) -
        Number(keyboard.has('KeyA') || keyboard.has('ArrowLeft')),
      sy =
        Number(keyboard.has('KeyS') || keyboard.has('ArrowDown')) -
        Number(keyboard.has('KeyW') || keyboard.has('ArrowUp'));
    const len = Math.max(1, Math.hypot(sx, sy));
    return { x: (sx * 0.86 + sy * 0.51) / len, z: (-sx * 0.51 + sy * 0.86) / len };
  };
  const relevant = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyE',
    'KeyQ',
    'Space',
    'Escape',
  ]);
  function handleKeyDown(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (!relevant.has(e.code)) return;
    if (getView() === 'play' || getView() === 'pause') {
      e.preventDefault();
      if (e.code === 'Escape' && !e.repeat) {
        if (getView() === 'play') pause();
        else resume();
        return;
      }
    }
    if (getView() !== 'play') return;
    keyboard.press(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyE') onAction('grab');
    if (e.code === 'Space') onAction('dash');
    if (e.code === 'KeyQ') onAction('stabilize');
  }
  const keyboard = new KeyboardInput(handleKeyDown, () => {
    if (document.hidden && getView() === 'play' && isSolo()) pause();
  });
  return {
    movement,
    clear: () => keyboard.clear(),
    dispose: () => keyboard.dispose(),
  };
}
