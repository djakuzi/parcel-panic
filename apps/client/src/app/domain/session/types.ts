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
  | 'fatal';

export type MatchResult = {
  won: boolean;
  delivered: number;
  quota: number;
  score: number;
  integrity: number;
};
