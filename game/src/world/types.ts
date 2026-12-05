import type { Difficulty, EventKind } from '../config/game.js';
import type { Player } from '../entities/player.js';
import type { Parcel } from '../entities/parcel.js';

export type World = {
  tick: number;
  gateTime: number;
  seed: number;
  difficulty: Difficulty;
  players: Player[];
  parcels: Parcel[];
  score: number;
  delivered: number;
  expressDelivered: number;
  teamDelivered: number;
  complexDelivered: number;
  quota: number;
  integrity: number;
  time: number;
  event: EventKind;
  eventTime: number;
  spawn: number;
  nextId: number;
  combo: number;
  comboTime: number;
  status: 'running' | 'won' | 'lost';
  notice: string;
  noticeTime: number;
};
