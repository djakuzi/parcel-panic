import { completedStages } from '@parcel-panic/game';
import type { World } from '@parcel-panic/game';
import type { BoxCommand, Color } from '@parcel-panic/engine/browser';

type Point = { x: number; z: number };
type Burst = Point & {
  at: number;
  color: Color;
  seed: number;
  kind: 'delivery' | 'pulse' | 'impact';
};
type CargoSample = Point & { stages: number; damage: number };
const success: Color = [0.35, 0.9, 0.5],
  failure: Color = [1, 0.45, 0.22],
  neutral: Color = [0.85, 0.82, 0.68],
  amber: Color = [1, 0.68, 0.25],
  cyan: Color = [0.25, 0.9, 0.83];

export class MatchEffects {
  private tick = -1;
  private arena: World['arenaId'] | null = null;
  private delivered = 0;
  private parcels = new Map<number, CargoSample>();
  private operators: { held: number; cooldown: number; stabilize: number; energy: number }[] = [];
  private bursts: Burst[] = [];

  reset() {
    this.tick = -1;
    this.arena = null;
    this.parcels.clear();
    this.operators = [];
    this.bursts = [];
  }

  update(world: World | null, now: number, reduced = false): BoxCommand[] {
    if (!world) {
      this.reset();
      return [];
    }
    if (world.tick < this.tick || world.arenaId !== this.arena) {
      this.reset();
      this.arena = world.arenaId;
    }
    if (world.tick !== this.tick) {
      const current = new Map(
        world.parcels.map((c) => [
          c.id,
          {
            x: c.x,
            z: c.z,
            stages: completedStages(c, world),
            damage: c.damage,
          },
        ]),
      );
      if (this.tick >= 0 && !reduced) {
        const removed = [...this.parcels].filter(([id]) => !current.has(id));
        const delivered = world.delivered - this.delivered;
        const color = delivered === 0 ? failure : delivered === removed.length ? success : neutral;
        for (const [id, p] of removed)
          this.bursts.push({ ...p, at: now, color, seed: id, kind: 'delivery' });
        for (const [id, p] of current) {
          const old = this.parcels.get(id);
          if (!old) continue;
          if (p.stages > old.stages) {
            this.bursts.push({ ...p, at: now, color: cyan, seed: id, kind: 'pulse' });
          } else if (p.damage > old.damage) {
            this.bursts.push({ ...p, at: now, color: amber, seed: id, kind: 'impact' });
          }
        }
        world.players.forEach((p, i) => {
          const old = this.operators[i];
          if (!old) return;
          const changed = p.held !== old.held || p.cooldown > old.cooldown + 0.3;
          const pulse = p.stabilize !== old.stabilize && old.energy - p.energy >= 12;
          if (changed || pulse) {
            this.bursts.push({
              x: p.x,
              z: p.z,
              at: now,
              color: i ? cyan : amber,
              seed: i,
              kind: 'pulse',
            });
          }
        });
      }
      this.parcels = current;
      this.operators = world.players.map(({ held, cooldown, stabilize, energy }) => ({
        held,
        cooldown,
        stabilize,
        energy,
      }));
      this.tick = world.tick;
      this.delivered = world.delivered;
    }
    if (reduced) {
      this.bursts = [];
      return [];
    }
    this.bursts = this.bursts.filter((b) => now - b.at < 0.65).slice(-12);
    const boxes: BoxCommand[] = [];
    for (const b of this.bursts) {
      const age = Math.max(0, now - b.at);
      const count = b.kind === 'delivery' ? 9 : 6;
      const size = 0.15 * (1 - age / 0.65);
      for (let i = 0; i < count; i++) {
        const angle = (i * Math.PI * 2) / count + b.seed * 0.73;
        const radius = 0.2 + age * (b.kind === 'pulse' ? 2 : 2.8);
        const height = b.kind === 'pulse' ? 0.12 : 0.35 + Math.max(0, 2.7 * age - 3 * age * age);
        boxes.push([
          b.x + Math.cos(angle) * radius,
          height,
          b.z + Math.sin(angle) * radius,
          size,
          size,
          size,
          b.color,
          angle + age * 5,
        ]);
      }
    }
    return boxes;
  }
}
