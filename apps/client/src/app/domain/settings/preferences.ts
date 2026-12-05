import { stored } from '../../../core/platform/tool/storage/index.js';

export type Settings = { quality: number; sound: boolean };

export function normalizeSettings(value: unknown): Settings {
  const candidate = typeof value === 'object' && value !== null ? (value as Partial<Settings>) : {};
  return {
    quality:
      typeof candidate.quality === 'number' && [1, 1.5, 2].includes(candidate.quality)
        ? candidate.quality
        : 1.5,
    sound: typeof candidate.sound === 'boolean' ? candidate.sound : true,
  };
}

export function loadSettings(): Settings {
  return normalizeSettings(stored<unknown>('pp-settings', null));
}

export function loadBest(): number {
  const best = stored('pp-best', 0);
  return Number.isFinite(best) ? best : 0;
}
