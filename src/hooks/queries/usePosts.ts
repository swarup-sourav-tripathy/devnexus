"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import {
  getPosts,
  getPost,
} from "@/services/post.service";

import type {
  PostFilters,
} from "@/services/post.service";

export const usePosts = (
  filters: PostFilters = {}
) =>
  useApiQuery(
    ["posts", "list", filters],
    (signal) => getPosts(filters, signal),
    {
      authRequired: false,
    }
  );

export const usePost = (id: string) =>
  useApiQuery(
    ["posts", "detail", id],
    (signal) => getPost(id, signal),
    {
      authRequired: false,
      enabled: Boolean(id),
    }
  );
