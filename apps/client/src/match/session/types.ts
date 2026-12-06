export type SessionRole = 'solo' | 'host' | 'guest';

export type View =
  | 'home'
  | 'solo'
  | 'multi'
  | 'lobby'
  | 'play'
  | 'pause'
  | 'disconnect'
  | 'result'
  | 'help'
  | 'settings'
  | 'profile'
  | 'fatal';

export type MatchResult = {
  arenaId: ArenaId;
  difficulty: Difficulty;
  mode: 'solo' | 'duo';
  won: boolean;
  stars: number;
  expressDelivered: number;
  teamDelivered: number;
  complexDelivered: number;
  delivered: number;
  quota: number;
  score: number;
  integrity: number;
};

import type { ArenaId, Difficulty } from '@parcel-panic/game';
export interface HudSnapshot {
  arena: string;
  fault: string;
  guide: string;
  urgent: string;
  contracts: string;
  quota: string;
  integrity: string;
  score: string;
  time: string;
  quotaWidth: string;
  integrityWidth: string;
  energyWidth: string;
  playerId: string;
  operator: string;
  operation: string;
  chain: string;
  cargoProgress: string;
  equipment: string;
  dispatch: string;
  held: string;
  combo: string;
  partner: string;
  task: string;
  gate: string;
  notice: string;
  event: string;
}
export interface MatchUi {
  view: View;
  role: SessionRole;
  difficulty: Difficulty;
  arenaId: ArenaId;
  connected: boolean;
  roomCode: string;
  roomInfo: string;
  error: string;
  linkStatus: string;
  hudVisible: boolean;
  hud: HudSnapshot;
  result: MatchResult | null;
}
export interface MatchPreferences {
  settings: { quality: number; sound: boolean; adaptive: boolean };
  canSelectArena(id: ArenaId): boolean;
  recordResult(result: MatchResult): void;
}
