export type FrameSample = { fps: number; frameP95: number; drawP95: number };

export class FrameStats {
  private previous: number | null = null;
  private intervals: number[] = [];
  private draws: number[] = [];
  private elapsed = 0;

  reset() {
    this.previous = null;
    this.intervals = [];
    this.draws = [];
    this.elapsed = 0;
  }

  add(now: number, drawMs: number): FrameSample | null {
    const delta = this.previous === null ? 0 : now - this.previous;
    this.previous = now;
    if (delta <= 0 || delta > 5000) {
      this.intervals = [];
      this.draws = [];
      this.elapsed = 0;
      return null;
    }
    this.intervals.push(delta);
    this.draws.push(drawMs);
    this.elapsed += delta;
    if (this.elapsed < 1000) return null;
    const p95 = (values: number[]) =>
      [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
    const sample = {
      fps: (this.intervals.length * 1000) / this.elapsed,
      frameP95: p95(this.intervals),
      drawP95: p95(this.draws),
    };
    this.intervals = [];
    this.draws = [];
    this.elapsed = 0;
    return sample;
  }
}
