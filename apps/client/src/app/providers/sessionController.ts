import { DT } from '../../config/configs/game.js';
import { EMPTY_INPUT, type Input } from '../../game/entities/player.js';
import type { World } from '../../game/world/types.js';
import { createWorld } from '../../game/world/createWorld.js';
import { interpolate } from '../../game/presentation/interpolate.js';
import { advanceAuthoritative, neutralInput } from '../../game/session/authoritative.js';
import { Renderer } from '../../engine/renderer/renderer.js';
import { FrameLoop } from '../../engine/loop/frameLoop.js';
import { FixedStep } from '../../engine/loop/fixedStep.js';
import { buildScene } from '../../game/presentation/scene.js';
import { Network, roomCode, validCode } from '../../game/network/session.js';
import type { Message } from '../../game/network/protocol.js';
import { closeAudio, playTone } from '../../core/platform/tool/audio/index.js';
import { copyText } from '../../core/platform/tool/clipboard/index.js';
import type { SessionRole, View } from '../domain/session/types.js';
import type { SessionActions } from '../domain/session/actions.js';
import { inviteUrl, parseInvite } from '../domain/session/invite.js';
import { projectHud } from '../domain/session/hud.js';
import type { usePreferencesStore } from '../stores/preferences.js';
import type { useSessionUiStore } from '../stores/sessionUi.js';
import { createMatchControls } from '../features/matchInput/controls.js';

export function createSessionController(
  ui: ReturnType<typeof useSessionUiStore>,
  preferences: ReturnType<typeof usePreferencesStore>,
  navigate: (view: View) => void,
) {
  let renderer: Renderer;
  let world: World | null = null,
    previous: World | null = null,
    snapshotAt = 0,
    net: Network | null = null,
    role: SessionRole = 'solo',
    paused = false,
    remotePaused = false,
    seq = 0,
    lastRemote = 0,
    remoteInput: Input = { ...EMPTY_INPUT },
    rtt = 0,
    lastSend = 0,
    lastPing = 0,
    lastState = 0,
    disconnectAt = 0,
    lastReady = 0,
    networkError = '',
    saved = false;
  let local: Input = { ...EMPTY_INPUT };
  let backTarget: () => void = home;

  function beep(freq = 420) {
    if (preferences.settings.sound) playTone(freq);
  }

  function setView(next: View) {
    ui.view = next;
    ui.role = role;
    ui.error = '';
    controls.clear();
    navigate(next);
  }

  function leave() {
    net?.close();
    net = null;
    role = 'solo';
    world = null;
    previous = null;
    paused = false;
    remotePaused = false;
    networkError = '';
    disconnectAt = 0;
    lastState = 0;
    ui.hudVisible = false;
    ui.linkStatus = '● OFFLINE';
    ui.connected = false;
    ui.roomCode = '';
    ui.roomInfo = '';
    ui.result = null;
  }
  function home() {
    leave();
    setView('home');
  }

  function soloMenu() {
    setView('solo');
  }

  function multiMenu() {
    setView('multi');
  }

  function joinRoom(value: string) {
    const code = value.trim().toLowerCase();
    if (!validCode(code)) {
      ui.error = 'Нужен код из 24 шестнадцатеричных символов.';
      return;
    }
    openRoom('guest', code);
  }

  function lobby() {
    if (!net) return;
    setView('lobby');
    ui.roomCode = net.code;
    ui.connected = net.connected;
    ui.roomInfo = net.connected
      ? 'Напарник подключён.'
      : 'Поиск напарника через публичные ретрансляторы…';
    ui.error = networkError;
  }

  function copyInvite() {
    if (!net) return;
    const code = net.code;
    const url = inviteUrl(location.href, code);
    void copyText(url)
      .then(() => {
        if (ui.view === 'lobby' && ui.roomCode === code) {
          ui.roomInfo = 'Ссылка скопирована.';
        }
      })
      .catch(() => {
        window.prompt('Скопируйте ссылку:', url);
      });
  }

  function openRoom(mode: 'host' | 'guest', code: string) {
    leave();
    role = mode;
    networkError = '';
    lastReady = performance.now();
    net = new Network(mode, code, {
      ready: () => {
        lastReady = performance.now();
        disconnectAt = 0;
        networkError = '';
        lastRemote = performance.now();
        if (world) {
          if (role === 'host') {
            paused = false;
            sendState();
            playing();
          } else {
            paused = false;
            lastState = performance.now();
            playing();
          }
        } else lobby();
      },
      lost: () => {
        disconnectAt = performance.now();
        remoteInput = neutralInput(world?.players[1]);
        if (world && world.status === 'running') {
          paused = true;
          connectionLost();
        } else if (ui.view === 'lobby') lobby();
      },
      message: receive,
      error: (s) => {
        networkError = s;
        ui.error = s;
      },
    });
    lobby();
    void net.connect();
  }
  function receive(m: Message) {
    const now = performance.now();
    if (m.type === 'input' && role === 'host') {
      remoteInput = m.input;
      lastRemote = now;
    }
    if (m.type === 'state' && role === 'guest') {
      if (world && m.world.tick < world.tick && ui.view !== 'lobby') return;
      const first = !world;
      previous = world ?? m.world;
      world = m.world;
      lastState = now;
      snapshotAt = now;
      remotePaused = m.paused;
      if (first) {
        local = { ...EMPTY_INPUT };
        saved = false;
        playing();
      }
      if (ui.view === 'disconnect' && net?.connected) {
        paused = false;
        playing();
      }
      if (world.status !== 'running' && ui.view !== 'result') result();
    }
    if (m.type === 'lobby' && role === 'guest') {
      world = null;
      previous = null;
      ui.hudVisible = false;
      paused = false;
      lobby();
    }
    if (m.type === 'pong') rtt = Math.max(0, Math.round(now - m.at));
  }
  function sendState() {
    if (world && role === 'host') net?.send({ v: 1, type: 'state', world, paused });
  }
  function startWorld(count: 1 | 2) {
    world = createWorld(count, ui.difficulty);
    previous = null;
    local = { ...EMPTY_INPUT };
    remoteInput = { ...EMPTY_INPUT };
    seq = 0;
    paused = false;
    remotePaused = false;
    saved = false;
    lastRemote = performance.now();
    playing();
    sendState();
  }
  function playing() {
    setView('play');
    if (world) ui.hud = projectHud(world, role, remotePaused);
    ui.hudVisible = true;
  }

  function pause() {
    if (!world || world.status !== 'running') return;
    paused = true;
    sendState();
    setView('pause');
  }

  function resume() {
    paused = false;
    playing();
    sendState();
  }
  function connectionLost() {
    setView('disconnect');
  }

  function result() {
    if (!world) return;
    const won = world.status === 'won';
    if (!saved) {
      saved = true;
      preferences.saveScore(world.score);
      beep(won ? 740 : 140);
    }
    ui.result = {
      won,
      delivered: world.delivered,
      quota: world.quota,
      score: world.score,
      integrity: Math.round(world.integrity),
    };
    setView('result');
  }

  function retry() {
    if (role === 'guest') return;
    if (role === 'solo') startWorld(1);
    else {
      world = null;
      previous = null;
      ui.hudVisible = false;
      net?.send({ v: 1, type: 'lobby' });
      lobby();
    }
  }

  function secondary(next: 'help' | 'settings') {
    backTarget = ui.view === 'pause' ? pause : home;
    setView(next);
  }

  const controls = createMatchControls(
    () => ui.view,
    () => role === 'solo',
    pause,
    resume,
    (action) => {
      local[action]++;
    },
  );
  const fixedStep = new FixedStep(DT);
  const frameLoop = new FrameLoop(frame);
  let lastHud = 0,
    oldScore = 0,
    oldIntegrity = 100;
  function frame(now: number, dt: number) {
    const move = controls.movement();
    local = { ...local, ...(ui.view === 'play' && !paused ? move : { x: 0, z: 0 }) };
    if (net) {
      ui.linkStatus = net.connected ? `● P2P / ${rtt || '—'} MS` : '○ P2P / WAIT';
      if (net.connected && now - lastPing > 2000) {
        lastPing = now;
        net.send({ v: 1, type: 'ping', at: now });
      }
      if (role === 'guest' && world && net.connected && now - lastSend > 50) {
        lastSend = now;
        net.send({ v: 1, type: 'input', seq: ++seq, input: local });
      }
      if (
        ui.view === 'lobby' &&
        !net.connected &&
        now - lastReady > 25000 &&
        !networkError
      ) {
        networkError = 'Поиск может занять время. Проверьте код, firewall и сеть.';
        ui.error = networkError;
      }
      if (
        world &&
        role === 'guest' &&
        net.connected &&
        now - lastState > 8000 &&
        ui.view === 'play'
      ) {
        paused = true;
        connectionLost();
      }
      if (disconnectAt && now - disconnectAt > 30000 && ui.view === 'disconnect') {
        net.close();
        net = null;
        ui.error = 'Время ожидания истекло. Вернитесь в меню.';
      }
    }
    if (world && role !== 'guest') {
      if (!paused && world.status === 'running') {
        advanceAuthoritative(world, fixedStep, dt, local, remoteInput, now - lastRemote);
      } else fixedStep.reset();
      if (role === 'host' && now - lastSend > 66) {
        lastSend = now;
        sendState();
      }
      if (world.status !== 'running' && ui.view !== 'result') result();
    }
    if (world && now - lastHud > 80) {
      lastHud = now;
      ui.hud = projectHud(world, role, remotePaused);
      if (world.score > oldScore) beep(690);
      if (world.integrity < oldIntegrity) beep(180);
      oldScore = world.score;
      oldIntegrity = world.integrity;
    }
    renderer.draw(
      buildScene(
        world && role === 'guest' && previous
          ? interpolate(previous, world, Math.min(1, (now - snapshotAt) / 66))
          : world,
        performance.now() / 1000,
      ),
      preferences.settings.quality,
    );
  }
  function start(canvas: HTMLCanvasElement) {
    renderer = new Renderer(canvas);
    const code = parseInvite(location.hash);
    if (code) openRoom('guest', code);
    else home();
    frameLoop.start();
  }
  function dispose() {
    frameLoop.stop();
    net?.close();
    renderer?.dispose();
    controls.dispose();
    closeAudio();
  }
  function click<Args extends unknown[]>(fn: (...args: Args) => void) {
    return (...args: Args) => {
      beep();
      fn(...args);
    };
  }

  const actions: SessionActions = {
    home: click(home),
    soloMenu: click(soloMenu),
    multiMenu: click(multiMenu),
    startSolo: click(() => startWorld(1)),
    createRoom: click(() => openRoom('host', roomCode())),
    joinRoom: click(joinRoom),
    launch: click(() => {
      if (net?.connected && role === 'host') startWorld(2);
    }),
    copyInvite: click(copyInvite),
    resume: click(resume),
    retry: click(retry),
    showHelp: click(() => secondary('help')),
    showSettings: click(() => secondary('settings')),
    back: click(() => backTarget()),
  };
  return { start, dispose, actions };
}
