export class FixedStep {
  private accumulator = 0;

  constructor(
    private readonly step: number,
    private readonly maxSteps = 6,
  ) {}

  advance(dt: number, update: () => void): void {
    this.accumulator += dt;
    let n = 0;
    while (this.accumulator >= this.step && n++ < this.maxSteps) {
      update();
      this.accumulator -= this.step;
    }
  }

  reset(): void {
    this.accumulator = 0;
  }
}
