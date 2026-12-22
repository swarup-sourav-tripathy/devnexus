import {
  api,
  apiPath,
  json,
} from "@/lib/api-client";

import type {
  Bookmark,
  BookmarkInput,
  BookmarkResult,
  BookmarkFilters,
  Page,
} from "@/types/api";

export const getBookmarks = (
  params: BookmarkFilters = {},
  signal?: AbortSignal,
) =>
  api<Page<Bookmark>>(
    apiPath(
      "/api/bookmarks",
      params,
    ),
    { signal },
  );

export const setBookmark = (
  input: BookmarkInput,
) =>
  api<BookmarkResult>(
    "/api/bookmarks",
    json("PUT", input),
  );
