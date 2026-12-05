import {
  createWorld,
  step,
  DT,
  EMPTY_INPUT,
  interpolate,
  DIFFICULTIES,
  type World,
  type Input,
  type Difficulty,
} from './world.js';
import { Renderer } from './renderer.js';
import { Network, roomCode, validCode } from './network.js';
import type { Message } from './protocol.js';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const screen = $('screen'),
  hud = $('hud'),
  status = $('link-status');
let renderer: Renderer;
let world: World | null = null,
  previous: World | null = null,
  snapshotAt = 0,
  net: Network | null = null,
  role: 'solo' | 'host' | 'guest' = 'solo',
  paused = false,
  remotePaused = false,
  view = 'home',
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
const keys = new Set<string>();
const stored = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
};
const store = (key: string, val: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
};
let settings = stored('pp-settings', { quality: 1.5, sound: true });
if (![1, 1.5, 2].includes(settings.quality)) settings.quality = 1.5;
let best = stored('pp-best', 0);
if (!Number.isFinite(best)) best = 0;
let audio: AudioContext | null = null;
function beep(freq = 420) {
  if (!settings.sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, audio.currentTime);
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.13);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  } catch {
    /* audio optional */
  }
}
const btn = (id: string, text: string, tag = '', kind = '') =>
  `<button class="btn ${kind}" id="${id}">${text}<span>${tag}</span></button>`;
function panel(content: string, home = false) {
  screen.innerHTML = `<article class="panel${home ? ' home' : ''}">${content}</article>`;
}
function bind(id: string, fn: () => void) {
  $(id)?.addEventListener('click', () => {
    beep();
    fn();
  });
}
function setView(next: string) {
  view = next;
  keys.clear();
}
function difficultyField() {
  return `<label>Уровень сложности<select id="difficulty"><option value="rookie">Стажёр / 6 грузов</option><option value="normal">Оператор / 9 грузов</option><option value="chaos">Катастрофа / 12 грузов</option></select></label>`;
}
function bindDifficulty() {
  const el = $<HTMLSelectElement>('difficulty');
  if (el) {
    el.value = difficulty;
    el.onchange = () => {
      if (DIFFICULTIES.includes(el.value as Difficulty)) difficulty = el.value as Difficulty;
    };
  }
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
  hud.hidden = true;
  status.textContent = '● OFFLINE';
}
function home() {
  leave();
  setView('home');
  panel(
    `<p class="eyebrow">Служба аномальной логистики / 07</p><h1>Parcel<br><em>Panic</em></h1><p>Неправильные посылки. Правильные адреса. Две минуты до закрытия смены.</p><div class="actions">${btn('solo', 'Одиночная смена', '01 / SOLO', 'primary')}${btn('multi', 'Кооператив', '02 / P2P')}${btn('help', 'Инструктаж', '03 / MANUAL')}${btn('settings', 'Настройки', '04 / CONFIG', 'secondary')}</div><p class="hint">Личный рекорд: ${best} очков · управление с клавиатуры</p>`,
    true,
  );
  bind('solo', soloMenu);
  bind('multi', multiMenu);
  bind('help', () => help(home));
  bind('settings', () => options(home));
}
function soloMenu() {
  setView('solo');
  panel(
    `<p class="eyebrow">Назначение смены</p><h2>Один оператор</h2><p>Доставляйте грузы в терминалы их цвета. Не дайте станции развалиться.</p>${difficultyField()}<div class="actions">${btn('start', 'Начать смену', '120 SEC', 'primary')}${btn('back', 'Назад', '', 'secondary')}</div>`,
  );
  bindDifficulty();
  bind('start', () => startWorld(1));
  bind('back', home);
}
function multiMenu() {
  setView('multi');
  panel(
    `<p class="eyebrow">WebRTC / P2P</p><h2>Два оператора</h2><p>Создайте закрытую комнату или введите код напарника. Не требуется игровой сервер; доступность зависит от сети.</p><div class="actions">${btn('create', 'Создать комнату', 'HOST', 'primary')}</div><label>Код комнаты<input id="room-input" autocomplete="off" spellcheck="false" placeholder="24 символа" maxlength="24"></label><div class="err" id="err"></div><div class="actions">${btn('join', 'Подключиться', 'GUEST')}${btn('back', 'Назад', '', 'secondary')}</div>`,
  );
  bind('create', () => openRoom('host', roomCode()));
  bind('join', () => {
    const code = $<HTMLInputElement>('room-input').value.trim().toLowerCase();
    if (!validCode(code)) {
      $('err').textContent = 'Нужен код из 24 шестнадцатеричных символов.';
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
  panel(
    `<p class="eyebrow">${role === 'host' ? 'HOST' : 'GUEST'} / P2P</p><h2>Шлюз связи</h2><div class="code">${code}</div><p id="room-info">${net.connected ? 'Напарник подключён.' : 'Поиск напарника через публичные ретрансляторы…'}</p><div class="err" id="err"></div>${role === 'host' ? difficultyField() : ''}<div class="actions">${btn('copy', 'Копировать ссылку', 'INVITE')}${role === 'host' ? btn('launch', 'Начать смену', 'CO-OP', 'primary') : ''}${btn('back', 'Покинуть комнату', '', 'secondary')}</div>`,
  );
  $('err').textContent = networkError;
  bindDifficulty();
  const launch = $<HTMLButtonElement>('launch');
  if (launch) launch.disabled = !net.connected;
  bind('launch', () => {
    if (net?.connected) startWorld(2);
  });
  bind('copy', () => {
    const url = new URL(location.href);
    url.hash = `room=${code}`;
    void navigator.clipboard
      .writeText(url.toString())
      .then(() => {
        $('room-info').textContent = 'Ссылка скопирована.';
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
      const rp = world?.players[1];
      remoteInput = {
        x: 0,
        z: 0,
        grab: rp?.grab ?? 0,
        dash: rp?.dash ?? 0,
        stabilize: rp?.stabilize ?? 0,
      };
      if (world && world.status === 'running') {
        paused = true;
        connectionLost();
      } else if (view === 'lobby') lobby();
    },
    message: receive,
    error: (s) => {
      networkError = s;
      const err = $('err');
      if (err) err.textContent = s;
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
    if (world && m.world.tick < world.tick && view !== 'lobby') return;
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
    if (view === 'disconnect' && net?.connected) {
      paused = false;
      playing();
    }
    if (world.status !== 'running' && view !== 'result') result();
  }
  if (m.type === 'lobby' && role === 'guest') {
    world = null;
    previous = null;
    hud.hidden = true;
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
  screen.replaceChildren();
  hud.hidden = false;
}
function pause() {
  if (!world || world.status !== 'running') return;
  paused = true;
  sendState();
  setView('pause');
  panel(
    `<p class="eyebrow">Shift suspended</p><h2>Пауза</h2><p>${role === 'guest' ? 'Ваш оператор остановлен; смена хоста продолжается.' : 'Игровое время остановлено.'}</p><div class="actions">${btn('resume', 'Продолжить', 'ESC', 'primary')}${btn('settings', 'Настройки')}${btn('help', 'Инструктаж')}${btn('exit', 'Завершить смену', '', 'secondary')}</div>`,
  );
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
  panel(
    `<p class="eyebrow">Connection interrupted</p><h2>Связь потеряна</h2><p>Смена приостановлена. Ожидаем того же напарника до 30 секунд. Не перезагружайте страницу.</p><div class="err" id="err"></div><div class="actions">${btn('exit', 'Вернуться в меню', '', 'secondary')}</div>`,
  );
  bind('exit', home);
}
function result() {
  if (!world) return;
  setView('result');
  const won = world.status === 'won';
  if (!saved) {
    saved = true;
    best = Math.max(best, world.score);
    store('pp-best', best);
    beep(won ? 740 : 140);
  }
  panel(
    `<p class="eyebrow">${won ? 'SHIFT COMPLETE' : 'SHIFT FAILED'}</p><h2>${won ? 'Смена выполнена' : 'Станция не справилась'}</h2><div class="statline"><span>${world.delivered}/${world.quota} грузов</span><span>${world.score} очков</span></div><p>Целостность станции: ${Math.round(world.integrity)}%. Личный рекорд: ${best}.</p><div class="actions">${role !== 'guest' ? btn('retry', role === 'solo' ? 'Новая смена' : 'Вернуться в лобби', 'RETRY', 'primary') : ''}${btn('exit', 'Главное меню', '', 'secondary')}</div>`,
  );
  bind('retry', () => {
    if (role === 'solo') startWorld(1);
    else {
      world = null;
      previous = null;
      hud.hidden = true;
      net?.send({ v: 1, type: 'lobby' });
      lobby();
    }
  });
  bind('exit', home);
}
function help(back: () => void) {
  setView('help');
  panel(
    `<p class="eyebrow">Field manual / 07</p><h2>Инструктаж оператора</h2><p>Цвет корпуса определяет терминал. Подойдите к грузу, нажмите E, тащите его в цветовую зону и нажмите E снова. Отпущенный груз должен остановиться внутри терминала.</p><div class="legend"><div><b>WASD / стрелки</b> — движение относительно экрана</div><div><b>E</b> — захват ближайшего груза / отпускание</div><div><b>SPACE</b> — рывок, расход 24 энергии</div><div><b>Q</b> — импульс: охлаждает и тормозит грузы рядом</div><div><b>Обычный</b> — базовый контейнер</div><div><b>Тяжёлый</b> — тёмные скобы, медленный, бонус +50; два оператора могут тянуть вместе</div><div><b>Магнитный</b> — сине-красный магнит притягивает соседние грузы</div><div><b>Летучий</b> — красная лампа, перегрев при захвате; охлаждайте Q</div><div><b>Скользкий</b> — белая полоса, долго движется по инерции</div><div><b>Ошибки</b> — неверный адрес, разрыв и переполнение повреждают станцию. Серии доставок повышают очки.</div></div><div class="actions">${btn('back', 'Назад', '', 'primary')}</div>`,
  );
  bind('back', back);
}
function options(back: () => void) {
  setView('settings');
  panel(
    `<p class="eyebrow">Operator configuration</p><h2>Настройки</h2><label>Масштаб рендеринга<select id="quality"><option value="1">Экономичный</option><option value="1.5">Сбалансированный</option><option value="2">Высокий</option></select></label><label>Звуки интерфейса и событий<input id="sound" type="checkbox"></label><p>Управление: WASD / стрелки, E, Q, SPACE, ESC. Переназначение клавиш пока не поддерживается.</p><div class="actions">${btn('back', 'Сохранить и вернуться', '', 'primary')}</div>`,
  );
  const q = $<HTMLSelectElement>('quality'),
    s = $<HTMLInputElement>('sound');
  q.value = String(settings.quality);
  s.checked = settings.sound;
  const save = () => {
    settings = { quality: Number(q.value), sound: s.checked };
    store('pp-settings', settings);
  };
  q.onchange = save;
  s.onchange = save;
  bind('back', () => {
    save();
    back();
  });
}
const movement = () => {
  const sx =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')),
    sy =
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const len = Math.max(1, Math.hypot(sx, sy));
  return { x: (sx * 0.86 + sy * 0.51) / len, z: (-sx * 0.51 + sy * 0.86) / len };
};
const relevant = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyE',
  'KeyQ',
  'Space',
  'Escape',
]);
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (!relevant.has(e.code)) return;
  if (view === 'play' || view === 'pause') {
    e.preventDefault();
    if (e.code === 'Escape' && !e.repeat) {
      if (view === 'play') pause();
      else resume();
      return;
    }
  }
  if (view !== 'play') return;
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyE') local.grab++;
  if (e.code === 'Space') local.dash++;
  if (e.code === 'KeyQ') local.stabilize++;
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => {
  keys.clear();
  if (document.hidden && view === 'play' && role === 'solo') pause();
});
function updateHud(w: World) {
  $('quota').textContent = `${w.delivered}/${w.quota}`;
  $('integrity').textContent = `${Math.round(w.integrity)}%`;
  $('score').textContent = String(w.score).padStart(4, '0');
  const time = Math.ceil(w.time);
  $('time').textContent =
    `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
  const p = w.players[role === 'guest' ? 1 : 0];
  $('quota-bar').style.width = `${(w.delivered / w.quota) * 100}%`;
  $('integrity-bar').style.width = `${w.integrity}%`;
  $('energy-bar').style.width = `${p.energy}%`;
  $('player-id').textContent = role === 'guest' ? '02' : '01';
  const held = w.parcels.find((c) => c.id === p.held);
  $('held').textContent = held
    ? `ГРУЗ #${held.id}${held.kind === 'volatile' ? ` / НАГРЕВ ${Math.round(held.heat * 10)}%` : ''}`
    : 'МАНИПУЛЯТОР СВОБОДЕН';
  $('notice').textContent = w.noticeTime > 0 ? w.notice : '';
  $('event').textContent = remotePaused
    ? 'ПАУЗА ХОСТА'
    : {
        calm: 'СТАБИЛЬНАЯ ЗОНА',
        wind: 'ГРАВИТАЦИОННЫЙ СКВОЗНЯК',
        blackout: 'ЭНЕРГОСЕТЬ НЕСТАБИЛЬНА',
        surge: 'МАГНИТНЫЙ ШТОРМ',
      }[w.event];
}
let last = performance.now(),
  acc = 0,
  lastHud = 0,
  oldScore = 0,
  oldIntegrity = 100;
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const move = movement();
  local = { ...local, ...(view === 'play' && !paused ? move : { x: 0, z: 0 }) };
  if (net) {
    status.textContent = net.connected ? `● P2P / ${rtt || '—'} MS` : '○ P2P / WAIT';
    if (net.connected && now - lastPing > 2000) {
      lastPing = now;
      net.send({ v: 1, type: 'ping', at: now });
    }
    if (role === 'guest' && world && net.connected && now - lastSend > 50) {
      lastSend = now;
      net.send({ v: 1, type: 'input', seq: ++seq, input: local });
    }
    if (view === 'lobby' && !net.connected && now - lastReady > 25000 && !networkError) {
      networkError = 'Поиск может занять время. Проверьте код, firewall и сеть.';
      const err = $('err');
      if (err) err.textContent = networkError;
    }
    if (world && role === 'guest' && net.connected && now - lastState > 8000 && view === 'play') {
      paused = true;
      connectionLost();
    }
    if (disconnectAt && now - disconnectAt > 30000 && view === 'disconnect') {
      net.close();
      net = null;
      const err = $('err');
      if (err) err.textContent = 'Время ожидания истекло. Вернитесь в меню.';
    }
  }
  if (world && role !== 'guest') {
    if (!paused && world.status === 'running') {
      acc += dt;
      let n = 0;
      while (acc >= DT && n++ < 6) {
        const rp = world.players[1];
        const remote =
          now - lastRemote < 350
            ? remoteInput
            : {
                x: 0,
                z: 0,
                grab: rp?.grab ?? 0,
                dash: rp?.dash ?? 0,
                stabilize: rp?.stabilize ?? 0,
              };
        step(world, [local, remote]);
        acc -= DT;
      }
    } else acc = 0;
    if (role === 'host' && now - lastSend > 66) {
      lastSend = now;
      sendState();
    }
    if (world.status !== 'running' && view !== 'result') result();
  }
  if (world && now - lastHud > 80) {
    lastHud = now;
    updateHud(world);
    if (world.score > oldScore) beep(690);
    if (world.integrity < oldIntegrity) beep(180);
    oldScore = world.score;
    oldIntegrity = world.integrity;
  }
  renderer.draw(
    world && role === 'guest' && previous
      ? interpolate(previous, world, Math.min(1, (now - snapshotAt) / 66))
      : world,
    settings.quality,
  );
  requestAnimationFrame(frame);
}
try {
  renderer = new Renderer($<HTMLCanvasElement>('arena'));
  const hash = location.hash.match(/^#room=([0-9a-f]{24})$/);
  if (hash) openRoom('guest', hash[1]);
  else home();
  requestAnimationFrame(frame);
  window.addEventListener(
    'pagehide',
    () => {
      net?.close();
      renderer.dispose();
      void audio?.close();
    },
    { once: true },
  );
} catch (e) {
  panel(
    '<p class="eyebrow">Hardware error</p><h2>Не удалось запустить игру</h2><p id="fatal"></p>',
  );
  $('fatal').textContent = e instanceof Error ? e.message : String(e);
}
