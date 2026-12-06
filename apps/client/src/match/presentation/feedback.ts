import type { World } from '@parcel-panic/game';
import {
  stationFault,
  productionRoute,
  controlActive,
  dualControl,
  dispatchWindow,
} from '@parcel-panic/game';

export type Cue =
  | 'grab'
  | 'release'
  | 'dash'
  | 'processed'
  | 'fault'
  | 'control'
  | 'dispatch'
  | 'impact';

export class MatchFeedback {
  private tick = -1;
  private arena: World['arenaId'] | null = null;
  private held = -1;
  private cooldown = 0;
  private fault = '';
  private control = false;
  private dispatch = false;
  private damage = new Map<number, number>();
  private work = new Map<number, number>();

  reset() {
    this.tick = -1;
    this.arena = null;
    this.work.clear();
    this.damage.clear();
  }

  update(w: World, playerIndex: number): Cue[] {
    const p = w.players[playerIndex];
    if (!p) return [];
    if (w.tick === this.tick && w.arenaId === this.arena) return [];
    const first = this.tick < 0 || w.tick < this.tick || w.arenaId !== this.arena;
    const fault = stationFault(w);
    const faultKind = fault && !fault.powered ? fault.kind : '';
    const control = controlActive(w) || dualControl(w);
    const dispatch = dispatchWindow(w) > 0;
    const cues: Cue[] = [];
    if (!first) {
      if (p.held !== this.held) cues.push(p.held >= 0 ? 'grab' : 'release');
      if (p.cooldown > this.cooldown + 0.3) cues.push('dash');
      if (faultKind && faultKind !== this.fault) cues.push('fault');
      if (control !== this.control) cues.push('control');
      if (dispatch && !this.dispatch) cues.push('dispatch');
      const damaged = w.parcels.some((c) => c.damage > (this.damage.get(c.id) ?? c.damage));
      if (damaged) cues.push('impact');
      if (
        w.parcels.some((c) => {
          const previous = this.work.get(c.id);
          if (previous === undefined) return false;
          const route = productionRoute(c, w);
          return route.some((_, i) => {
            const limit = (i + 1) / route.length;
            return previous < limit && c.work >= limit;
          });
        })
      )
        cues.push('processed');
    }
    this.tick = w.tick;
    this.arena = w.arenaId;
    this.held = p.held;
    this.cooldown = p.cooldown;
    this.fault = faultKind;
    this.control = control;
    this.dispatch = dispatch;
    this.damage = new Map(w.parcels.map((c) => [c.id, c.damage]));
    this.work = new Map(w.parcels.map((c) => [c.id, c.work]));
    return cues;
  }
}
