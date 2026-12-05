import { inject, type InjectionKey } from 'vue';
import type { SessionActions } from '../domain/session/actions.js';

export const sessionActionsKey: InjectionKey<SessionActions> = Symbol('session-actions');

export function useSessionActions(): SessionActions {
  const actions = inject(sessionActionsKey);
  if (!actions) throw Error('Session actions provider is missing.');
  return actions;
}
