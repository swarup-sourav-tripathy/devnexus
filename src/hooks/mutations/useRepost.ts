"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import { setContentRepost } from
  "@/services/repost.service";

export function useRepost() {
  return useApiMutation(setContentRepost, [
    "questions",
    "posts",
    "feed",
    "profiles",
    "bookmarks",
    "notifications",
  ]);
}
