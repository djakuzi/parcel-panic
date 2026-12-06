import type { World } from '@parcel-panic/game';
import type { BoxCommand, Color } from '@parcel-panic/engine/browser';
type Point = { x: number; z: number };
type Burst = Point & { at: number; color: Color; seed: number };
const success: Color = [0.35, 0.9, 0.5],
  failure: Color = [1, 0.45, 0.22];
export class MatchEffects {
  private tick = -1;
  private arena: World['arenaId'] | null = null;
  private delivered = 0;
  private parcels = new Map<number, Point>();
  private bursts: Burst[] = [];
  update(world: World | null, now: number): BoxCommand[] {
    if (!world) {
      this.tick = -1;
      this.arena = null;
      this.parcels.clear();
      this.bursts = [];
      return [];
    }
    if (world.tick < this.tick || world.arenaId !== this.arena) {
      this.tick = -1;
      this.arena = world.arenaId;
      this.parcels.clear();
      this.bursts = [];
    }
    if (world.tick !== this.tick) {
      const current = new Map(world.parcels.map((c) => [c.id, { x: c.x, z: c.z }]));
      if (this.tick >= 0) {
        for (const [id, p] of this.parcels)
          if (!current.has(id)) {
            this.bursts.push({
              ...p,
              at: now,
              color: world.delivered > this.delivered ? success : failure,
              seed: id,
            });
          }
      }
      this.parcels = current;
      this.tick = world.tick;
      this.delivered = world.delivered;
    }
    this.bursts = this.bursts.filter((b) => now - b.at < 0.65).slice(-12);
    const boxes: BoxCommand[] = [];
    for (const b of this.bursts) {
      const age = Math.max(0, now - b.at),
        size = 0.15 * (1 - age / 0.65);
      for (let i = 0; i < 9; i++) {
        const angle = (i * Math.PI * 2) / 9 + b.seed * 0.73,
          radius = 0.2 + age * 2.8;
        boxes.push([
          b.x + Math.cos(angle) * radius,
          0.35 + Math.max(0, 2.7 * age - 3 * age * age),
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
