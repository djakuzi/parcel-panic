import { defineStore } from 'pinia';
import { ref, shallowRef } from 'vue';
import type { ArenaId, Difficulty } from '../../match/index.js';
import type { HudSnapshot } from '../../match/index.js';
import type { MatchResult, SessionRole, View } from '../../match/index.js';

export const useSessionUiStore = defineStore('session-ui', () => {
  const view = ref<View>('home');
  const role = ref<SessionRole>('solo');
  const difficulty = ref<Difficulty>('normal');
  const arenaId = ref<ArenaId>('sector07');
  const connected = ref(false);
  const roomCode = ref('');
  const roomInfo = ref('');
  const error = ref('');
  const linkStatus = ref('● OFFLINE');
  const hudVisible = ref(false);
  const hud = shallowRef<HudSnapshot>({
    arena: '',
    fault: '',
    guide: '',
    urgent: '',
    contracts: '',
    quota: '0/9',
    integrity: '100%',
    score: '0000',
    time: '02:00',
    quotaWidth: '0%',
    integrityWidth: '100%',
    energyWidth: '100%',
    playerId: '01',
    operator: '',
    operation: '',
    chain: '',
    cargoProgress: '',
    equipment: '',
    dispatch: '',
    held: 'E: захват · Q: импульс',
    combo: '×1',
    partner: '',
    task: '0 на обработке',
    gate: 'Ворота закрыты',
    notice: '',
    event: 'СТАБИЛЬНАЯ ЗОНА',
  });
  const result = shallowRef<MatchResult | null>(null);
  return {
    view,
    role,
    difficulty,
    arenaId,
    connected,
    roomCode,
    roomInfo,
    error,
    linkStatus,
    hudVisible,
    hud,
    result,
  };
});
