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
  let samples = 0;
  let sampling = false;
  let lastTick = -1;
  let lastArena: World['arenaId'] | null = null;

  function resetStats() {
    stats.reset();
    samples = 0;
    sampling = false;
    lastTick = -1;
    lastArena = null;
    if (!surface) return;
    for (const key of [
      'fps',
      'frameP95',
      'drawP95',
      'frameSamples',
      'renderCacheHits',
      'renderCacheMisses',
      'renderVertices',
      'renderDrawCalls',
      'renderUploadBytes',
      'renderBufferBytes',
      'renderStaticVertices',
      'renderStaticUploadBytes',
      'renderCulledVertices',
      'renderCulledBoxes',
    ]) {
      delete surface.dataset[key];
    }
  }

  return {
    attach(canvas: HTMLCanvasElement) {
      renderer = new Renderer(canvas);
      surface = canvas;
      resetStats();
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
      resetStats();
      surface = undefined;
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
      if (surface && renderer && w && !document.hidden) {
        if (w.tick < lastTick || w.arenaId !== lastArena) resetStats();
        sampling = true;
        lastTick = w.tick;
        lastArena = w.arenaId;
        const sample = stats.add(start, performance.now() - start);
        if (sample) {
          surface.dataset.fps = sample.fps.toFixed(1);
          surface.dataset.frameP95 = sample.frameP95.toFixed(1);
          surface.dataset.drawP95 = sample.drawP95.toFixed(1);
          const metrics = renderer.metrics();
          surface.dataset.renderCacheHits = String(metrics.cacheHits);
          surface.dataset.renderCacheMisses = String(metrics.cacheMisses);
          surface.dataset.renderVertices = String(metrics.vertices);
          surface.dataset.renderDrawCalls = String(metrics.drawCalls);
          surface.dataset.renderUploadBytes = String(metrics.uploadBytes);
          surface.dataset.renderBufferBytes = String(metrics.bufferBytes);
          surface.dataset.renderStaticVertices = String(metrics.staticVertices);
          surface.dataset.renderStaticUploadBytes = String(metrics.staticUploadBytes);
          surface.dataset.renderCulledVertices = String(metrics.culledVertices);
          surface.dataset.renderCulledBoxes = String(metrics.culledBoxes);
          surface.dataset.frameSamples = String(++samples);
        }
      } else if (sampling) {
        resetStats();
      }
    },
  };
}
