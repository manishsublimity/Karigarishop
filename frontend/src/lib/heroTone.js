import { useSyncExternalStore } from 'react';

// Lets a page tell the header whether its hero is dark (white header text) or light.
let dark = true;
const subs = new Set();

export function setHeroDark(v) {
  if (dark === v) return;
  dark = v;
  subs.forEach((f) => f());
}

export function useHeroDark() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => dark);
}
