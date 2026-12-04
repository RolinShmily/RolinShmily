import { useSyncExternalStore } from "react";

interface QueryEntry {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => boolean;
}

const cache = new Map<string, QueryEntry>();

const getEntry = (query: string): QueryEntry => {
  const cached = cache.get(query);
  if (cached) return cached;

  const mql = window.matchMedia(query);
  const entry: QueryEntry = {
    subscribe: (onChange) => {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    getSnapshot: () => mql.matches,
  };
  cache.set(query, entry);
  return entry;
};

/** Reactive `matchMedia` hook with a stable subscription per query string. */
export function useMediaQuery(query: string): boolean {
  const entry = getEntry(query);
  return useSyncExternalStore(entry.subscribe, entry.getSnapshot, () => false);
}
