"use client";

import { useEffect, useState } from "react";

import { useDraftStore } from "@/store/draft.store";

export function useDraftHydrated() {
  const [hydrated, setHydrated] =
    useState(false);

  useEffect(() => {
    const persist = useDraftStore.persist;

    if (!persist) {
      setHydrated(true);
      return;
    }

    const unsubscribe =
      persist.onFinishHydration(() => {
        setHydrated(true);
      });

    setHydrated(persist.hasHydrated());

    return unsubscribe;
  }, []);

  return hydrated;
}
