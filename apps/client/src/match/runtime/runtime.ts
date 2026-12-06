import { DT } from '@parcel-panic/game';
import { FixedStep } from '@parcel-panic/engine';
import { FrameLoop, Renderer } from '@parcel-panic/engine/browser';
import type { Input } from '@parcel-panic/game';
import type { World } from '@parcel-panic/game';
import { SnapshotInterpolator } from '../synchronization/interpolate.js';
import { MatchEffects } from '../presentation/effects.js';
import { buildScene } from '../presentation/scene.js';
import { FrameStats } from './frameStats.js';
import { AdaptiveResolution } from './adaptiveResolution.js';
import type { Network } from '../network/session.js';
import { advanceAuthoritative } from '../authority/authoritative.js';

export function createGameRuntime(frame: (now: number, dt: number) => void) {
  const fixedStep = new FixedStep(DT);
  const loop = new FrameLoop(frame);
  let renderer: Renderer | undefined;
  const effects = new MatchEffects();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interpolation = new SnapshotInterpolator();
  const stats = new FrameStats();
  const resolution = new AdaptiveResolution();
  let priorQuality = -1;
  let priorAdaptive = false;
  let surface: HTMLCanvasElement | undefined;
  let samples = 0;
  let sampling = false;
  let lastTick = -1;
  let lastArena: World['arenaId'] | null = null;

  function resetStats() {
    stats.reset();
    samples = 0;
    sampling = false;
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
      'renderShapeHits',
      'renderShapeMisses',
      'renderShapeCount',
      'renderScale',
      'gpuSupported',
      'gpuMs',
      'gpuSamples',
      'gpuPending',
      'networkStateSent',
      'networkStateReceived',
      'networkStateCharsSent',
      'networkStateCharsReceived',
      'networkInputSent',
      'networkInputReceived',
      'networkBusyDrops',
      'networkSendErrors',
    ]) {
      delete surface.dataset[key];
    }
  }

  return {
    attach(canvas: HTMLCanvasElement) {
      renderer = new Renderer(canvas);
      surface = canvas;
      resolution.reset();
      resetStats();
    },
    start() {
      loop.start();
    },
    stop() {
      loop.stop();
    },
    disposeRenderer() {
      interpolation.reset();
      effects.reset();
      renderer?.dispose();
      renderer = undefined;
      resolution.reset();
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
      adaptive = false,
      active = true,
      network: Network | null = null,
    ) {
      const start = performance.now();
      if (quality !== priorQuality || adaptive !== priorAdaptive) {
        priorQuality = quality;
        priorAdaptive = adaptive;
        resolution.reset();
        resetStats();
      }
      if (!w || w.tick < lastTick || w.arenaId !== lastArena) {
        resolution.reset();
        if (sampling) resetStats();
      }
      lastTick = w?.tick ?? -1;
      lastArena = w?.arenaId ?? null;
      const scale = adaptive && w ? resolution.scale : 1;
      if (!w || !previous) interpolation.reset();
      const scene =
        w && previous ? interpolation.sample(previous, w, Math.min(1, snapshotAge / 66)) : w;
      const now = start / 1000;
      const render = buildScene(scene, motion.matches ? 0 : now, playerIndex);
      const bursts = effects.update(w, now, motion.matches || !active);
      renderer?.draw(
        { ...render, boxes: bursts.length ? [...render.boxes, ...bursts] : render.boxes },
        quality,
        scale,
      );
      if (surface && renderer && w && active && !document.hidden) {
        sampling = true;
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
          surface.dataset.renderShapeHits = String(metrics.shapeHits);
          surface.dataset.renderShapeMisses = String(metrics.shapeMisses);
          surface.dataset.renderShapeCount = String(metrics.shapeCount);
          surface.dataset.renderScale = String(scale);
          surface.dataset.gpuSupported = String(metrics.gpuSupported);
          surface.dataset.gpuSamples = String(metrics.gpuSamples);
          surface.dataset.gpuPending = String(metrics.gpuPending);
          if (metrics.gpuMs === null) delete surface.dataset.gpuMs;
          else surface.dataset.gpuMs = metrics.gpuMs.toFixed(3);
          if (network) {
            const flow = network.metrics();
            surface.dataset.networkStateSent = String(flow.stateSent);
            surface.dataset.networkStateReceived = String(flow.stateReceived);
            surface.dataset.networkStateCharsSent = String(flow.stateCharsSent);
            surface.dataset.networkStateCharsReceived = String(flow.stateCharsReceived);
            surface.dataset.networkInputSent = String(flow.inputSent);
            surface.dataset.networkInputReceived = String(flow.inputReceived);
            surface.dataset.networkBusyDrops = String(flow.busyDrops);
            surface.dataset.networkSendErrors = String(flow.sendErrors);
          }
          surface.dataset.frameSamples = String(++samples);
          if (adaptive && resolution.observe(sample)) stats.reset();
        }
      } else if (sampling) {
        resetStats();
      }
    },
  };
}
