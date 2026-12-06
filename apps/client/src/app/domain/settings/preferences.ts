export type Settings = { quality: number; sound: boolean; adaptive: boolean };

export function normalizeSettings(value: unknown): Settings {
  const candidate = typeof value === 'object' && value !== null ? (value as Partial<Settings>) : {};
  return {
    quality:
      typeof candidate.quality === 'number' && [1, 1.5, 2].includes(candidate.quality)
        ? candidate.quality
        : 1.5,
    sound: typeof candidate.sound === 'boolean' ? candidate.sound : true,
    adaptive: typeof candidate.adaptive === 'boolean' ? candidate.adaptive : true,
  };
}
