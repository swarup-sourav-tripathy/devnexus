"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { useAccountScope } from "@/hooks/query-helpers";

import { getFeed } from "@/services/feed.service";

import { useUIStore } from "@/store/ui.store";

import type { FeedScope } from "@/types/api";

export function useFeed(
  limit = 20,
  feedScope: FeedScope = "personalized",
) {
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
      feedScope,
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
          scope: feedScope,
        },
        signal
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled: isReady && Boolean(user),
  });
}
