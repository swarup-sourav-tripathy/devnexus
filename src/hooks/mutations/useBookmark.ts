"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { setBookmark } from "@/services/bookmark.service";

export const useBookmark = () =>
  useApiMutation(setBookmark, [
    "bookmarks",
    "questions",
    "posts",
    "feed",
    "search",
  ]);
