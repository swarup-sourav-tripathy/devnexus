"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getBookmarks } from "@/services/bookmark.service";
import type { Pagination } from "@/types/api";

export const useBookmarks = (filters: Pagination = {}) =>
  useApiQuery(["bookmarks", filters], (signal) =>
    getBookmarks(filters, signal),
  );
