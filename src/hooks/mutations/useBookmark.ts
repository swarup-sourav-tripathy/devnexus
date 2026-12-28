"use client";

import type {
  InfiniteData,
} from "@tanstack/react-query";

import { useApiMutation } from "@/hooks/query-helpers";

import { setBookmark } from "@/services/bookmark.service";

import {
  updateCachedBookmarkStatus,
} from "@/lib/published-feed";

import type {
  Bookmark,
  Page,
} from "@/types/api";

export const useBookmark = () =>
  useApiMutation(
    setBookmark,
    [
      "bookmarks",
      "questions",
      "posts",
      "feed",
      "search",
    ],

    true,

    async (result, input, client, userId) => {
      if (!userId) return;

      const bookmarksKey = [
        "account",
        userId,
        "bookmarks",
        "infinite",
      ];

      await Promise.all([
        client.cancelQueries({
          queryKey: bookmarksKey,
        }),

        updateCachedBookmarkStatus(
          client,
          userId,
          input,
          result.bookmarked,
        ),
      ]);

      if (!result.bookmarked) {
        client.setQueriesData<
          InfiniteData<Page<Bookmark>>
        >(
          {
            queryKey: bookmarksKey,
          },

          (previous) =>
            previous
              ? {
                  ...previous,

                  pages: previous.pages.map(
                    (page) => ({
                      ...page,

                      items: page.items.filter(
                        (item) =>
                          !(item.targetType === input.targetType && item.targetId === input.targetId),
                      ),
                    }),
                  ),
                }
              : previous,
        );
      }
    },
  );
