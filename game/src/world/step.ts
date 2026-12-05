import { DT } from '../config/game.js';
import type { Input } from '../entities/player.js';
import { updateEquipment } from '../systems/equipment.js';
import { resolveCollisions } from '../systems/collisions.js';
import { resolveDeliveries } from '../systems/delivery.js';
import { resolveMatch, updateMatchTime } from '../systems/match.js';
import { updateParcels } from '../systems/parcels.js';
import { updatePlayers } from '../systems/players.js';
import { updateProcessing } from '../systems/processing.js';
import { updateSpawning } from '../systems/spawn.js';
import type { World } from './types.js';

export function step(w: World, inputs: readonly Input[], dt = DT) {
  if (w.status !== 'running') return;
  updateMatchTime(w, dt);
  updatePlayers(w, inputs, dt);
  updateEquipment(w, dt);
  updateParcels(w, dt);
  resolveCollisions(w);
  updateProcessing(w, dt);
  resolveDeliveries(w);
  updateSpawning(w, dt);
  resolveMatch(w);
}
