import { useSyncExternalStore } from "react";

/** A tiny shared value that components can subscribe to. */
export function external<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  };
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((fn) => fn());
    },
    /** `select` picks out a part, so a component only updates when that part changes. It must return a plain value. */
    use: <S = T>(select: (value: T) => S = (v) => v as unknown as S) => useSyncExternalStore(subscribe, () => select(value), () => select(initial)),
  };
}
