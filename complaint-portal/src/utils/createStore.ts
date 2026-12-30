import { useSyncExternalStore } from "react";

/** A small shared value that every open screen follows. */
export function createStore<T>(initial: T) {
  let state = initial;
  let text = JSON.stringify(initial);
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const get = () => state;

  return {
    get,
    /** Screens are only redrawn when something really changed. */
    set(next: T) {
      const nextText = JSON.stringify(next);
      if (nextText === text) return;
      state = next;
      text = nextText;
      listeners.forEach((listener) => listener());
    },
    reset() {
      this.set(initial);
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}
