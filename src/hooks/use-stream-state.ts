"use client";

import {
  useCallback,
  useSyncExternalStore,
} from "react";

interface StreamStore<T> {
  getLatestValue: () => T;
  subscribe: (listener: () => void) => () => void;
}

export function useStreamState<T>(
  store: StreamStore<T>,
): T {
  const subscribe = useCallback(
    (listener: () => void) =>
      store.subscribe(listener),
    [store],
  );

  const getSnapshot = useCallback(
    () => store.getLatestValue(),
    [store],
  );

  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );
}
