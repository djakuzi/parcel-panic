import {
  getArena,
  nextStation,
  isExpress,
  stationFault,
  findGrabTarget,
  operatorRole,
  engineerPowered,
  canRechargePartner,
  priorityKind,
  isPriorityOrder,
  productionRoute,
  completedStages,
  focusPriority,
  controlActive,
  dualControl,
  dispatchWindow,
  inHandoff,
  type World,
} from '@parcel-panic/game';
import type { SessionRole, HudSnapshot } from './types.js';

export function projectHud(w: World, role: SessionRole, remotePaused: boolean): HudSnapshot {
  const time = Math.ceil(w.time);
  const p = w.players[role === 'guest' ? 1 : 0];
  const specialization = operatorRole(w, role === 'guest' ? 1 : 0);
  const powered = engineerPowered(w);
  const priority = priorityKind(w);
  const names = { heavy: 'тяжёлые', fragile: 'хрупкие', reactor: 'реакторы' };
  const priorityName = names[priority];
  const arena = getArena(w.arenaId);
  const activeControl = controlActive(w);
  const synchronized = dualControl(w);
  const dispatch = dispatchWindow(w);
  const equipment = arena.controlPad
    ? w.arenaId === 'factory'
      ? activeControl
        ? 'Конвейер: влево'
        : 'Конвейер: вправо · пульт слева'
      : activeControl
        ? 'Гравитация подавлена'
        : 'Гравитация активна · пульт справа'
    : 'Два пульта: ворота и питание';
  const held = w.parcels.find((c) => c.id === p.held);
  const station = held ? nextStation(held, w) : null;
  const focus = focusPriority(w, role === 'guest' ? 1 : 0);
  const stationLabels = { magnet: 'Сканер', volatile: 'Охладитель', packer: 'Упаковщик' };
  const route = focus ? productionRoute(focus, w) : [];
  const done = focus ? completedStages(focus, w) : 0;
  const remaining = route.slice(done).map((kind) => stationLabels[kind]);
  if (focus) remaining.push(['A', 'B', 'C'][focus.target]);
  const chain = focus ? `#${focus.id} · ${done}/${route.length} · ${remaining.join(' → ')}` : '';
  const stationName =
    station === 'magnet'
      ? 'фиолетовом сканере'
      : station === 'volatile'
        ? 'голубом охладителе'
        : 'оранжевом упаковщике';
  const urgent = w.parcels
    .filter(isExpress)
    .sort((a, b) => a.deadline - a.age - (b.deadline - b.age))[0];
  const fault = stationFault(w);
  const faultName = fault
    ? { magnet: 'Сканер', volatile: 'Охладитель', packer: 'Упаковщик' }[fault.kind]
    : '';
  const faultStatus = fault?.powered ? 'резервное питание' : 'сбой, встаньте на площадку питания';
  return {
    chain,
    cargoProgress: held && station ? String(Math.round(held.work * 100)) + '%' : '',
    equipment: w.players.length === 2 ? equipment : '',
    dispatch: dispatch > 0 ? 'Окно отгрузки · +80 · ' + Math.ceil(dispatch) + ' с' : '',
    fault: fault ? `${faultName} · ${faultStatus} · ${Math.ceil(fault.remaining)} с` : '',
    arena: getArena(w.arenaId).name,
    guide:
      w.difficulty === 'rookie' && w.delivered === 0
        ? !held
          ? '1 · Подойдите к контейнеру, затем E'
          : station
            ? '2 · Оставьте груз на ' + stationName
            : '3 · Доставьте груз в терминал ' +
              ['A', 'B', 'C'][held.target] +
              ', нажмите E и дождитесь остановки'
        : '',
    urgent: urgent
      ? 'Срочный #' +
        urgent.id +
        ' → ' +
        ['A', 'B', 'C'][urgent.target] +
        ' · ' +
        Math.ceil(urgent.deadline - urgent.age) +
        ' с'
      : 'Срочные грузы отмечены золотым маяком',
    contracts:
      'Срочные ' +
      Math.min(w.expressDelivered, 2) +
      '/2 · ' +
      (w.players.length === 2
        ? 'Командные ' + Math.min(w.teamDelivered, 2)
        : 'Сложные ' + Math.min(w.complexDelivered, 2)) +
      '/2',
    quota: `${w.delivered}/${w.quota}`,
    integrity: `${Math.round(w.integrity)}%`,
    score: String(w.score).padStart(4, '0'),
    time: `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`,
    quotaWidth: `${(w.delivered / w.quota) * 100}%`,
    integrityWidth: `${w.integrity}%`,
    energyWidth: `${p.energy}%`,
    playerId: role === 'guest' ? '02' : '01',
    operator:
      specialization === 'logistics'
        ? 'Логист · ускоренная перевозка'
        : specialization === 'engineer'
          ? 'Инженер · усиленный Q'
          : '',
    operation:
      specialization === 'universal'
        ? ''
        : synchronized
          ? 'Синхронизация · станции ускорены'
          : inHandoff(w, p)
            ? 'Зона передачи · E отпустить / взять'
            : powered
              ? 'Инженер на питании · логист к станции'
              : canRechargePartner(w, p)
                ? 'Q · передать напарнику 16 энергии'
                : 'Приоритет сектора: ' + priorityName,
    held: held
      ? isPriorityOrder(held, w)
        ? station
          ? 'Приоритет · ' + stationLabels[station]
          : 'Приоритет готов · E отпустить'
        : held.kind === 'reactor'
          ? station
            ? 'Реактор · ' + (station === 'magnet' ? 'сканер → охлаждение' : 'охлаждение')
            : 'Реактор готов · E отпустить'
          : held.kind === 'fragile'
            ? station
              ? 'Хрупкий · упаковщик · ' + Math.round(held.damage * 100) + '% урон'
              : 'Упакован · E отпустить'
            : held.kind === 'magnet' && station
              ? 'Магнит · сканер'
              : held.kind === 'volatile'
                ? (station ? 'Охладитель · ' : 'На отправку · ') +
                  Math.round(held.heat * 10) +
                  '% нагрев'
                : held.kind === 'heavy'
                  ? 'Тяжёлый · E: вдвоём'
                  : 'Q: бросить · E: отпустить'
      : findGrabTarget(w, p)
        ? 'E: взять доступный груз'
        : 'Подойдите к грузу · Q: импульс',
    combo: '×' + Math.max(1, w.combo),
    partner:
      w.players.length === 2 ? Math.round(w.players[role === 'guest' ? 0 : 1].energy) + '%' : '',
    task: w.parcels.filter((c) => c.work < 1).length + ' на обработке',
    gate:
      w.gateTime > 0
        ? 'Ворота открыты · ' + Math.ceil(w.gateTime) + ' с'
        : 'Ворота закрыты · наступи на кнопку',
    notice: w.noticeTime > 0 ? w.notice : '',
    event: remotePaused
      ? 'ПАУЗА ХОСТА'
      : {
          calm: 'СТАБИЛЬНАЯ ЗОНА',
          wind: 'ГРАВИТАЦИОННЫЙ СКВОЗНЯК',
          blackout: 'ЭНЕРГОСЕТЬ НЕСТАБИЛЬНА',
          surge: 'МАГНИТНЫЙ ШТОРМ',
        }[w.event],
  };
}
