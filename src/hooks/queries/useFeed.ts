"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { useAccountScope } from "@/hooks/query-helpers";

import { getFeed } from "@/services/feed.service";

import { useUIStore } from "@/store/ui.store";

export function useFeed(limit = 20) {
  const { user, isReady, scope } = useAccountScope();

  const selectedType = useUIStore(
    (state) => state.feedContentType
  );

  const contentType =
    selectedType === "all"
      ? undefined
      : selectedType;

  return useInfiniteQuery({
    queryKey: [
      ...scope,
      "feed",
      limit,
      contentType,
    ],

    initialPageParam: undefined as string | undefined,

    queryFn: ({ pageParam, signal }) =>
      getFeed(
        {
          cursor: pageParam,
          limit,
          contentType,
        },
        signal
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled: isReady && Boolean(user),
  });
}
