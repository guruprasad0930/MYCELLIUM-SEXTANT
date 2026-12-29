export const GAME_STATES = {
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  GAME_OVER: "gameover",
  VICTORY: "victory",
};

export class StateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.current = initialState;
    this.previous = null;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  is(state) {
    return this.current === state;
  }

  transition(nextState, payload = null) {
    if (this.current === nextState) return false;
    this.previous = this.current;
    this.current = nextState;
    for (const listener of this.listeners) {
      listener(this.current, this.previous, payload);
    }
    return true;
  }
}
