"use client";

import { useEffect, useMemo } from "react";

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAccountScope } from "@/hooks/query-helpers";

import { getFeed } from "@/services/feed.service";

import { useUIStore } from "@/store/ui.store";

import {
  FEED_SYNC_POLL_MS,
  publishedFeedKey,
  removePublishedItems,
  type PendingPublication,
} from "@/lib/published-feed";

import type { FeedScope } from "@/types/api";

export function useFeed(
  limit = 20,
  feedScope: FeedScope = "personalized",
) {
  const { user, isReady, scope } = useAccountScope();

  const client = useQueryClient();

  const selectedType = useUIStore(
    (state) => state.feedContentType,
  );

  const contentType =
    selectedType === "all"
      ? undefined
      : selectedType;

  const { data: publications } =
    useQuery<PendingPublication[]>({
      queryKey: publishedFeedKey(
        user?.id ?? "guest",
      ),
      queryFn: async () => [],
      initialData: [],
      enabled: false,
      staleTime: Infinity,
    });

  const relevantPublications = publications.filter(
    ({ item }) =>
      !contentType ||
      item.contentType === contentType,
  );

  const feed = useInfiniteQuery({
    queryKey: [
      ...scope,
      "feed",
      feedScope,
      limit,
      contentType,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: ({ pageParam, signal }) =>
      getFeed(
        {
          cursor: pageParam,
          limit,
          contentType,
          scope: feedScope,
        },
        signal,
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled: isReady && Boolean(user),

    refetchInterval: (query) => {
      const synchronizedIds = new Set(
        (query.state.data?.pages ?? [])
          .flatMap((page) => page.items)
          .map((item) => item.id),
      );

      const waitingForSync =
        relevantPublications.some(
          ({ item, pollUntil }) =>
            Date.now() < pollUntil &&
            !synchronizedIds.has(item.id),
        );

      return isReady && user && waitingForSync
        ? FEED_SYNC_POLL_MS
        : false;
    },

    refetchIntervalInBackground: false,
  });

  const synchronizedIds = useMemo(
    () =>
      new Set(
        (feed.data?.pages ?? [])
          .flatMap((page) => page.items)
          .map((item) => item.id),
      ),
    [feed.data],
  );

  useEffect(() => {
    if (!user) return;

    const completedIds = publications
      .filter(({ item }) =>
        synchronizedIds.has(item.id),
      )
      .map(({ item }) => item.id);

    if (completedIds.length) {
      removePublishedItems(
        client,
        user.id,
        completedIds,
      );
    }
  }, [
    client,
    user,
    publications,
    synchronizedIds,
  ]);

  const publishedItems = relevantPublications
    .filter(
      ({ item }) => !synchronizedIds.has(item.id),
    )
    .map(({ item }) => item);

  return {
    ...feed,
    publishedItems,
  };
}
