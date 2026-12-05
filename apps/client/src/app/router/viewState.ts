export type View =
  | 'home'
  | 'solo'
  | 'multi'
  | 'lobby'
  | 'play'
  | 'pause'
  | 'disconnect'
  | 'result'
  | 'help'
  | 'settings';

export function createViewRouter(onTransition: () => void) {
  let current: View = 'home';
  return {
    get current() {
      return current;
    },
    go(next: View) {
      current = next;
      onTransition();
    },
  };
}
