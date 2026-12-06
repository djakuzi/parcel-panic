import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import HomeView from '../view/menu/HomeView.vue';
import SoloView from '../view/menu/SoloView.vue';
import MultiView from '../view/menu/MultiView.vue';
import HelpView from '../view/menu/HelpView.vue';
import LobbyView from '../view/lobby/LobbyView.vue';
import SettingsView from '../view/settings/SettingsView.vue';
import ResultView from '../view/result/ResultView.vue';
import ProfileView from '../view/profile/ProfileView.vue';
import PauseOverlay from '../overlay/PauseOverlay.vue';
import DisconnectOverlay from '../overlay/DisconnectOverlay.vue';
import FatalOverlay from '../overlay/FatalOverlay.vue';

const PlayView = defineComponent({ name: 'PlayView', render: () => null });

export function createAppRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/solo', name: 'solo', component: SoloView },
      { path: '/multi', name: 'multi', component: MultiView },
      { path: '/lobby', name: 'lobby', component: LobbyView },
      { path: '/play', name: 'play', component: PlayView },
      { path: '/pause', name: 'pause', component: PauseOverlay },
      { path: '/disconnect', name: 'disconnect', component: DisconnectOverlay },
      { path: '/result', name: 'result', component: ResultView },
      { path: '/profile', name: 'profile', component: ProfileView },
      { path: '/help', name: 'help', component: HelpView },
      { path: '/settings', name: 'settings', component: SettingsView },
      { path: '/fatal', name: 'fatal', component: FatalOverlay },
    ],
  });
}
