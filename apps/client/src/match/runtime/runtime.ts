import { DT } from '@parcel-panic/game';
import { FixedStep } from '@parcel-panic/engine';
import { FrameLoop, Renderer } from '@parcel-panic/engine/browser';
import type { Input } from '@parcel-panic/game';
import type { World } from '@parcel-panic/game';
import { interpolate } from '../synchronization/interpolate.js';
import { MatchEffects } from '../presentation/effects.js';
import { buildScene } from '../presentation/scene.js';
import { advanceAuthoritative } from '../authority/authoritative.js';

export function createGameRuntime(frame: (now: number, dt: number) => void) {
  const fixedStep = new FixedStep(DT);
  const loop = new FrameLoop(frame);
  let renderer: Renderer | undefined;
  const effects = new MatchEffects();

  return {
    attach(canvas: HTMLCanvasElement) {
      renderer = new Renderer(canvas);
    },
    start() {
      loop.start();
    },
    stop() {
      loop.stop();
    },
    disposeRenderer() {
      renderer?.dispose();
      renderer = undefined;
    },
    reset() {
      fixedStep.reset();
    },
    advance(w: World, dt: number, local: Input, remote: Input, remoteAge: number) {
      advanceAuthoritative(w, fixedStep, dt, local, remote, remoteAge);
    },
    draw(
      w: World | null,
      previous: World | null,
      snapshotAge: number,
      quality: number,
      playerIndex = 0,
    ) {
      const scene = w && previous ? interpolate(previous, w, Math.min(1, snapshotAge / 66)) : w;
      const now = performance.now() / 1000;
      const render = buildScene(scene, now, playerIndex);
      renderer?.draw({ ...render, boxes: [...render.boxes, ...effects.update(w, now)] }, quality);
    },
  };
}
