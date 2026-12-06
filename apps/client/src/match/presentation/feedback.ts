import type { World } from '@parcel-panic/game';
import { stationFault } from '@parcel-panic/game';

export type Cue = 'grab' | 'release' | 'dash' | 'processed' | 'fault';

export class MatchFeedback {
  private tick = -1;
  private arena: World['arenaId'] | null = null;
  private held = -1;
  private cooldown = 0;
  private fault = '';
  private work = new Map<number, number>();

  reset() {
    this.tick = -1;
    this.arena = null;
    this.work.clear();
  }

  update(w: World, playerIndex: number): Cue[] {
    const p = w.players[playerIndex];
    if (!p) return [];
    if (w.tick === this.tick && w.arenaId === this.arena) return [];
    const first = this.tick < 0 || w.tick < this.tick || w.arenaId !== this.arena;
    const fault = stationFault(w);
    const faultKind = fault && !fault.powered ? fault.kind : '';
    const cues: Cue[] = [];
    if (!first) {
      if (p.held !== this.held) cues.push(p.held >= 0 ? 'grab' : 'release');
      if (p.cooldown > this.cooldown + 0.3) cues.push('dash');
      if (faultKind && faultKind !== this.fault) cues.push('fault');
      if (
        w.parcels.some((c) => {
          const previous = this.work.get(c.id);
          return previous !== undefined && previous < 1 && c.work >= 1;
        })
      )
        cues.push('processed');
    }
    this.tick = w.tick;
    this.arena = w.arenaId;
    this.held = p.held;
    this.cooldown = p.cooldown;
    this.fault = faultKind;
    this.work = new Map(w.parcels.map((c) => [c.id, c.work]));
    return cues;
  }
}
