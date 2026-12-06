import { EMPTY_INPUT, createWorld, shiftStars, type Input, type World } from '@parcel-panic/game';
import { createGameRuntime } from '../runtime/runtime.js';
import { neutralInput } from '../authority/authoritative.js';
import { Network, roomCode, validCode } from '../network/session.js';
import type { Message } from '../network/protocol.js';
import { closeAudio, playTone, copyText } from '../../core/index.js';
import type { SessionRole, View, MatchUi, MatchPreferences } from './types.js';
import type { SessionActions } from './actions.js';
import { inviteUrl, parseInvite } from './invite.js';
import { projectHud } from './hud.js';
import { MatchFeedback, type Cue } from '../presentation/feedback.js';
import { createMatchControls } from '../input/controls.js';

export function createMatch(
  ui: MatchUi,
  preferences: MatchPreferences,
  navigate: (view: View) => void,
) {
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
  const feedback = new MatchFeedback();
  const tones: Record<Cue, number> = {
    grab: 510,
    release: 330,
    dash: 270,
    processed: 820,
    fault: 150,
    control: 640,
    dispatch: 980,
    impact: 210,
  };

  function beep(freq = 420, delay = 0) {
    if (preferences.settings.sound) playTone(freq, delay);
  }

  function setView(next: View) {
    ui.view = next;
    ui.role = role;
    ui.error = '';
    controls.clear();
    navigate(next);
  }

  function leave() {
    feedback.reset();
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

  function selectAvailableArena() {
    if (!preferences.canSelectArena(ui.arenaId)) ui.arenaId = 'sector07';
  }

  function soloMenu() {
    selectAvailableArena();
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
    if (mode === 'host') selectAvailableArena();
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
    if (m.type === 'input' && role === 'host' && world?.status === 'running') {
      remoteInput = m.input;
      lastRemote = now;
    }
    if (m.type === 'state' && role === 'guest') {
      if (world && m.world.tick < world.tick && ui.view !== 'lobby') return;
      const first = !world;
      previous = world ?? m.world;
      world = m.world;
      ui.arenaId = world.arenaId;
      lastState = now;
      disconnectAt = 0;
      snapshotAt = now;
      remotePaused = m.paused;
      if (first) {
        feedback.reset();
        oldScore = 0;
        oldIntegrity = 100;
        oldGate = false;
        local = neutralInput(world.players[1]);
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
    if (world && role === 'host') net?.send({ v: 5, type: 'state', world, paused });
  }
  function startWorld(count: 1 | 2) {
    feedback.reset();
    selectAvailableArena();
    world = createWorld(count, ui.difficulty, undefined, ui.arenaId);
    oldScore = 0;
    oldIntegrity = 100;
    oldGate = false;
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
    ui.result = {
      arenaId: world.arenaId,
      difficulty: world.difficulty,
      mode: role === 'solo' ? 'solo' : 'duo',
      won,
      stars: shiftStars(world),
      expressDelivered: world.expressDelivered,
      teamDelivered: world.teamDelivered,
      complexDelivered: world.complexDelivered,
      delivered: world.delivered,
      quota: world.quota,
      score: world.score,
      integrity: Math.round(world.integrity),
    };
    if (!saved) {
      saved = true;
      preferences.recordResult(ui.result);
      beep(won ? 740 : 140);
    }
    setView('result');
  }

  function retry() {
    if (role === 'guest') return;
    if (role === 'solo') startWorld(1);
    else {
      world = null;
      previous = null;
      ui.hudVisible = false;
      net?.send({ v: 5, type: 'lobby' });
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
  const runtime = createGameRuntime(frame);
  let lastHud = 0,
    oldScore = 0,
    oldIntegrity = 100,
    oldGate = false;
  function frame(now: number, dt: number) {
    const move = controls.movement();
    local = { ...local, ...(ui.view === 'play' && !paused ? move : { x: 0, z: 0 }) };
    if (net) {
      ui.linkStatus = net.connected ? `● P2P / ${rtt || '—'} MS` : '○ P2P / WAIT';
      if (net.connected && now - lastPing > 2000) {
        lastPing = now;
        net.send({ v: 5, type: 'ping', at: now });
      }
      if (role === 'guest' && world && net.connected && now - lastSend > 50) {
        lastSend = now;
        net.send({ v: 5, type: 'input', seq: ++seq, input: local });
      }
      if (ui.view === 'lobby' && !net.connected && now - lastReady > 25000 && !networkError) {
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
        disconnectAt = now;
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
        runtime.advance(world, dt, local, remoteInput, now - lastRemote);
      } else runtime.reset();
      if (role === 'host' && now - lastSend > 66) {
        lastSend = now;
        sendState();
      }
      if (world.status !== 'running' && ui.view !== 'result') result();
    }
    if (world && now - lastHud > 80) {
      lastHud = now;
      ui.hud = projectHud(world, role, remotePaused);
      const cues = feedback.update(world, role === 'guest' ? 1 : 0);
      for (const [i, cue] of cues.entries()) beep(tones[cue], i * 0.07);
      if (world.score > oldScore) {
        beep(690);
        if (preferences.settings.sound) playTone(920, 0.09);
      }
      if (world.gateTime > 0 && !oldGate) beep(520);
      oldGate = world.gateTime > 0;
      if (world.integrity < oldIntegrity) beep(180);
      oldScore = world.score;
      oldIntegrity = world.integrity;
    }
    runtime.draw(
      world,
      role === 'guest' ? previous : null,
      now - snapshotAt,
      preferences.settings.quality,
      role === 'guest' ? 1 : 0,
      preferences.settings.adaptive,
      ui.view === 'play',
      net,
    );
  }
  function start(canvas: HTMLCanvasElement) {
    runtime.attach(canvas);
    const code = parseInvite(location.hash);
    if (code) openRoom('guest', code);
    else home();
    runtime.start();
  }
  function dispose() {
    runtime.stop();
    net?.close();
    runtime.disposeRenderer();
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
    showProfile: click(() => setView('profile')),
    back: click(() => backTarget()),
  };
  return { start, dispose, actions };
}
