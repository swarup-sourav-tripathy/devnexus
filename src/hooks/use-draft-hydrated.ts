"use client";

import { useSyncExternalStore } from "react";
import { useDraftStore } from "@/store/draft.store";

function subscribe(onStoreChange: () => void) {
  const persist = useDraftStore.persist;

  if (!persist) {
    return () => {};
  }

  const unsubscribeHydrate =
    persist.onHydrate(onStoreChange);

  const unsubscribeFinish =
    persist.onFinishHydration(onStoreChange);

  return () => {
    unsubscribeHydrate();
    unsubscribeFinish();
  };
}

function getSnapshot() {
  return useDraftStore.persist?.hasHydrated() ?? true;
}

function getServerSnapshot() {
  return false;
}

export function useDraftHydrated() {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}
