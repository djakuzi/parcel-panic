import { DT, type Difficulty } from '../../../config/configs/game.js';
import { EMPTY_INPUT, type Input } from '../../../game/entities/player.js';
import type { World } from '../../../game/world/types.js';
import { createWorld } from '../../../game/world/createWorld.js';
import { interpolate } from '../../../game/presentation/interpolate.js';
import { advanceAuthoritative, neutralInput } from '../../../game/session/authoritative.js';
import { Renderer } from '../../../engine/renderer/renderer.js';
import { FrameLoop } from '../../../engine/loop/frameLoop.js';
import { FixedStep } from '../../../engine/loop/fixedStep.js';
import { buildScene } from '../../../game/presentation/scene.js';
import { Network, roomCode, validCode } from '../../../game/network/session.js';
import type { Message } from '../../../game/network/protocol.js';
import { closeAudio, playTone } from '../../../core/platform/tool/audio/index.js';
import { copyText } from '../../../core/platform/tool/clipboard/index.js';
import type { SessionRole } from '../../domain/session/types.js';
import { createViewRouter, type View } from '../../router/viewState.js';
import { createPreferences } from '../../stores/preferences.js';
import { createPanel } from '../../shared/components/panel.js';
import {
  homeScreen,
  soloScreen,
  multiScreen,
  helpScreen,
  readRoomCode,
} from '../../view/menu/screens.js';
import { lobbyScreen, setLaunchEnabled, setRoomInfo } from '../../view/lobby/screen.js';
import { pauseScreen, disconnectScreen } from '../../overlay/screens.js';
import { resultScreen } from '../../view/result/screen.js';
import { settingsScreen, bindSettings } from '../../view/settings/screen.js';
import { setHudVisible, updateHud } from '../../view/game/hud.js';
import { setLinkStatus } from '../../layouts/status.js';
import { bindDifficulty } from '../matchSetup/difficulty.js';
import { createMatchControls } from '../matchInput/controls.js';

export function createSessionController(canvas: HTMLCanvasElement) {
  let renderer: Renderer;
  let world: World | null = null,
    previous: World | null = null,
    snapshotAt = 0,
    net: Network | null = null,
    role: SessionRole = 'solo',
    paused = false,
    remotePaused = false,
    difficulty: Difficulty = 'normal',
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
  const preferences = createPreferences();
  function beep(freq = 420) {
    if (preferences.settings.sound) playTone(freq);
  }
  const screen = createPanel(beep);
  const panel = screen.show;
  const bind = screen.bind;
  const router = createViewRouter(() => controls.clear());
  function setView(next: View) {
    router.go(next);
  }
  function bindMatchDifficulty() {
    bindDifficulty(difficulty, (next) => {
      difficulty = next;
    });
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
    setHudVisible(false);
    setLinkStatus('● OFFLINE');
  }
  function home() {
    leave();
    setView('home');
    panel(homeScreen(preferences.best), true);
    bind('solo', soloMenu);
    bind('multi', multiMenu);
    bind('help', () => help(home));
    bind('settings', () => options(home));
  }
  function soloMenu() {
    setView('solo');
    panel(soloScreen());
    bindMatchDifficulty();
    bind('start', () => startWorld(1));
    bind('back', home);
  }
  function multiMenu() {
    setView('multi');
    panel(multiScreen());
    bind('create', () => openRoom('host', roomCode()));
    bind('join', () => {
      const code = readRoomCode();
      if (!validCode(code)) {
        screen.error('Нужен код из 24 шестнадцатеричных символов.');
        return;
      }
      openRoom('guest', code);
    });
    bind('back', home);
  }
  function lobby() {
    if (!net) return;
    setView('lobby');
    const code = net.code;
    panel(lobbyScreen(role, code, net.connected));
    screen.error(networkError);
    bindMatchDifficulty();
    setLaunchEnabled(net.connected);
    bind('launch', () => {
      if (net?.connected) startWorld(2);
    });
    bind('copy', () => {
      const url = new URL(location.href);
      url.hash = `room=${code}`;
      void copyText(url.toString())
        .then(() => {
          setRoomInfo('Ссылка скопирована.');
        })
        .catch(() => {
          window.prompt('Скопируйте ссылку:', url.toString());
        });
    });
    bind('back', home);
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
        } else if (router.current === 'lobby') lobby();
      },
      message: receive,
      error: (s) => {
        networkError = s;
        screen.error(s);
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
      if (world && m.world.tick < world.tick && router.current !== 'lobby') return;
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
      if (router.current === 'disconnect' && net?.connected) {
        paused = false;
        playing();
      }
      if (world.status !== 'running' && router.current !== 'result') result();
    }
    if (m.type === 'lobby' && role === 'guest') {
      world = null;
      previous = null;
      setHudVisible(false);
      paused = false;
      lobby();
    }
    if (m.type === 'pong') rtt = Math.max(0, Math.round(now - m.at));
  }
  function sendState() {
    if (world && role === 'host') net?.send({ v: 1, type: 'state', world, paused });
  }
  function startWorld(count: 1 | 2) {
    world = createWorld(count, difficulty);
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
    screen.clear();
    setHudVisible(true);
  }
  function pause() {
    if (!world || world.status !== 'running') return;
    paused = true;
    sendState();
    setView('pause');
    panel(pauseScreen(role));
    bind('resume', resume);
    bind('settings', () => options(pause));
    bind('help', () => help(pause));
    bind('exit', home);
  }
  function resume() {
    paused = false;
    playing();
    sendState();
  }
  function connectionLost() {
    setView('disconnect');
    panel(disconnectScreen());
    bind('exit', home);
  }
  function result() {
    if (!world) return;
    setView('result');
    const won = world.status === 'won';
    if (!saved) {
      saved = true;
      preferences.saveScore(world.score);
      beep(won ? 740 : 140);
    }
    panel(resultScreen(world, role, preferences.best));
    bind('retry', () => {
      if (role === 'solo') startWorld(1);
      else {
        world = null;
        previous = null;
        setHudVisible(false);
        net?.send({ v: 1, type: 'lobby' });
        lobby();
      }
    });
    bind('exit', home);
  }
  function help(back: () => void) {
    setView('help');
    panel(helpScreen());
    bind('back', back);
  }
  function options(back: () => void) {
    setView('settings');
    panel(settingsScreen());
    const save = bindSettings(preferences.settings, preferences.saveSettings);
    bind('back', () => {
      save();
      back();
    });
  }
  const controls = createMatchControls(
    () => router.current,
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
    local = { ...local, ...(router.current === 'play' && !paused ? move : { x: 0, z: 0 }) };
    if (net) {
      setLinkStatus(net.connected ? `● P2P / ${rtt || '—'} MS` : '○ P2P / WAIT');
      if (net.connected && now - lastPing > 2000) {
        lastPing = now;
        net.send({ v: 1, type: 'ping', at: now });
      }
      if (role === 'guest' && world && net.connected && now - lastSend > 50) {
        lastSend = now;
        net.send({ v: 1, type: 'input', seq: ++seq, input: local });
      }
      if (
        router.current === 'lobby' &&
        !net.connected &&
        now - lastReady > 25000 &&
        !networkError
      ) {
        networkError = 'Поиск может занять время. Проверьте код, firewall и сеть.';
        screen.error(networkError);
      }
      if (
        world &&
        role === 'guest' &&
        net.connected &&
        now - lastState > 8000 &&
        router.current === 'play'
      ) {
        paused = true;
        connectionLost();
      }
      if (disconnectAt && now - disconnectAt > 30000 && router.current === 'disconnect') {
        net.close();
        net = null;
        screen.error('Время ожидания истекло. Вернитесь в меню.');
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
      if (world.status !== 'running' && router.current !== 'result') result();
    }
    if (world && now - lastHud > 80) {
      lastHud = now;
      updateHud(world, role, remotePaused);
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
  function start() {
    renderer = new Renderer(canvas);
    const hash = location.hash.match(/^#room=([0-9a-f]{24})$/);
    if (hash) openRoom('guest', hash[1]);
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
  return { start, dispose };
}
