"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import {
  useApiQuery,
  useAccountScope,
} from "@/hooks/query-helpers";

import {
  getBookmarks,
} from "@/services/bookmark.service";

import type {
  BookmarkFilters,
} from "@/types/api";

export type BookmarkContentType = NonNullable<
  BookmarkFilters["contentType"]
>;

export const useBookmarks = (
  filters: BookmarkFilters = {},
) =>
  useApiQuery(
    ["bookmarks", filters],

    (signal) =>
      getBookmarks(filters, signal),
  );

export function useInfiniteBookmarks(
  contentType: BookmarkContentType = "all",
  limit = 20,
) {
  const { user, isReady, scope } =
    useAccountScope();

  return useInfiniteQuery({
    queryKey: [
      ...scope,
      "bookmarks",
      "infinite",
      contentType,
      limit,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: ({ pageParam, signal }) =>
      getBookmarks(
        {
          contentType,
          cursor: pageParam,
          limit,
        },
        signal,
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled: isReady && Boolean(user),
  });
}
