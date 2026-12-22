"use client";

import {
  useApiQuery,
} from "@/hooks/query-helpers";

import {
  getBookmarks,
} from "@/services/bookmark.service";

import type {
  BookmarkFilters,
} from "@/types/api";

export const useBookmarks = (
  filters: BookmarkFilters = {},
) =>
  useApiQuery(
    ["bookmarks", filters],
    (signal) =>
      getBookmarks(filters, signal),
  );
