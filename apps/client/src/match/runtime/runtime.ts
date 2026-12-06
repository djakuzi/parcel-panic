import { DT } from '@parcel-panic/game';
import { FixedStep } from '@parcel-panic/engine';
import { FrameLoop, Renderer } from '@parcel-panic/engine/browser';
import type { Input } from '@parcel-panic/game';
import type { World } from '@parcel-panic/game';
import { interpolate } from '../synchronization/interpolate.js';
import { MatchEffects } from '../presentation/effects.js';
import { buildScene } from '../presentation/scene.js';
import { FrameStats } from './frameStats.js';
import { advanceAuthoritative } from '../authority/authoritative.js';

export function createGameRuntime(frame: (now: number, dt: number) => void) {
  const fixedStep = new FixedStep(DT);
  const loop = new FrameLoop(frame);
  let renderer: Renderer | undefined;
  const effects = new MatchEffects();
  const stats = new FrameStats();
  let surface: HTMLCanvasElement | undefined;

  return {
    attach(canvas: HTMLCanvasElement) {
      renderer = new Renderer(canvas);
      surface = canvas;
      stats.reset();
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
      surface = undefined;
      stats.reset();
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
      const start = performance.now();
      const scene = w && previous ? interpolate(previous, w, Math.min(1, snapshotAge / 66)) : w;
      const now = start / 1000;
      const render = buildScene(scene, now, playerIndex);
      const bursts = effects.update(w, now);
      renderer?.draw(
        { ...render, boxes: bursts.length ? [...render.boxes, ...bursts] : render.boxes },
        quality,
      );
      if (surface && w && !document.hidden) {
        const sample = stats.add(start, performance.now() - start);
        if (sample) {
          surface.dataset.fps = sample.fps.toFixed(1);
          surface.dataset.frameP95 = sample.frameP95.toFixed(1);
          surface.dataset.drawP95 = sample.drawP95.toFixed(1);
        }
      } else {
        stats.reset();
        if (surface) {
          delete surface.dataset.fps;
          delete surface.dataset.frameP95;
          delete surface.dataset.drawP95;
        }
      }
    },
  };
}
