export type Kind =
  | 'standard'
  | 'heavy'
  | 'magnet'
  | 'volatile'
  | 'slippery'
  | 'reactor'
  | 'fragile';
export type Difficulty = 'rookie' | 'normal' | 'chaos';
export type EventKind = 'calm' | 'wind' | 'blackout' | 'surge';
export const KINDS: Kind[] = [
  'standard',
  'heavy',
  'magnet',
  'volatile',
  'slippery',
  'reactor',
  'fragile',
];
export const EVENTS: EventKind[] = ['calm', 'wind', 'blackout', 'surge'];
export const DIFFICULTIES: Difficulty[] = ['rookie', 'normal', 'chaos'];
export const DT = 1 / 60;
export const MATCH_DURATION = 120;
export const MAX_PARCELS = 18;
export const QUOTAS = { rookie: 6, normal: 9, chaos: 12 };
export const SPAWN_INTERVALS = { rookie: 6, normal: 4.7, chaos: 3.2 };

export type StationKind = 'magnet' | 'volatile' | 'packer';
