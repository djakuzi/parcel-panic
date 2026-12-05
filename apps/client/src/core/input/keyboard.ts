export class KeyboardInput {
  private readonly keys = new Set<string>();
  private readonly onKeyUp = (event: KeyboardEvent) => this.keys.delete(event.code);
  private readonly onBlur = () => this.clear();
  private readonly onVisibility = () => {
    this.clear();
    this.onVisibilityChange();
  };

  constructor(
    private readonly onKeyDown: (event: KeyboardEvent) => void,
    private readonly onVisibilityChange: () => void,
    private readonly source: Window = window,
    private readonly doc: Document = document,
  ) {
    source.addEventListener('keydown', onKeyDown);
    source.addEventListener('keyup', this.onKeyUp);
    source.addEventListener('blur', this.onBlur);
    doc.addEventListener('visibilitychange', this.onVisibility);
  }

  has(code: string): boolean {
    return this.keys.has(code);
  }

  press(code: string): void {
    this.keys.add(code);
  }

  clear(): void {
    this.keys.clear();
  }

  dispose(): void {
    this.source.removeEventListener('keydown', this.onKeyDown);
    this.source.removeEventListener('keyup', this.onKeyUp);
    this.source.removeEventListener('blur', this.onBlur);
    this.doc.removeEventListener('visibilitychange', this.onVisibility);
    this.clear();
  }
}
