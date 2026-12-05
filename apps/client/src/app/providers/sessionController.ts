import { createMatch, type View } from '../../match/index.js';
import type { usePreferencesStore } from '../stores/preferences.js';
import type { useSessionUiStore } from '../stores/sessionUi.js';
export function createSessionController(
  ui: ReturnType<typeof useSessionUiStore>,
  preferences: ReturnType<typeof usePreferencesStore>,
  navigate: (view: View) => void,
) {
  return createMatch(ui, preferences, navigate);
}
