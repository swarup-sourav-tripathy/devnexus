"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import {
  getPosts,
  getPost,
} from "@/services/post.service";

import type {
  PostFilters,
} from "@/types/api";

export const usePosts = (
  filters: PostFilters = {}
) =>
  useApiQuery(
    ["posts", "list", filters],
    (signal) => getPosts(filters, signal),
  );

export const usePost = (id: string) =>
  useApiQuery(
    ["posts", "detail", id],
    (signal) => getPost(id, signal),
    {
      enabled: Boolean(id),
    }
  );
