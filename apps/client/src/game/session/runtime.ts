import { DT } from '../../config/configs/game.js';
import { FixedStep, FrameLoop, Renderer } from '../../engine/index.js';
import type { Input } from '../entities/player.js';
import type { World } from '../world/types.js';
import { interpolate } from '../presentation/interpolate.js';
import { buildScene } from '../presentation/scene.js';
import { advanceAuthoritative } from './authoritative.js';

export function createGameRuntime(frame: (now: number, dt: number) => void) {
  const fixedStep = new FixedStep(DT);
  const loop = new FrameLoop(frame);
  let renderer: Renderer | undefined;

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
    draw(w: World | null, previous: World | null, snapshotAge: number, quality: number) {
      const scene = w && previous ? interpolate(previous, w, Math.min(1, snapshotAge / 66)) : w;
      renderer?.draw(buildScene(scene, performance.now() / 1000), quality);
    },
  };
}
