"use client";

import {
  useApiQuery,
  useAccountScope,
} from "@/hooks/query-helpers";

import {
  useInfiniteQuery,
} from "@tanstack/react-query";

import {
  getComments,
} from "@/services/comment.service";

import type {
  CommentTarget,
  CommentFilters,
} from "@/types/api";

export const useComments = (
  target: CommentTarget,
  filters: CommentFilters = {},
) =>
  useApiQuery(
    ["comments", target, filters],
    (signal) =>
      getComments(
        target,
        filters,
        signal,
      ),
    {
      enabled: Boolean(target.targetId),
    },
  );

export const useReplies = (
  target: CommentTarget,
  parentCommentId: string,
  filters: CommentFilters = {},
) =>
  useApiQuery(
    [
      "comments",
      "replies",
      target.targetType,
      target.targetId,
      parentCommentId,
      filters,
    ],
    (signal) =>
      getComments(
        target,
        {
          ...filters,
          parentCommentId,
        },
        signal,
      ),
    {
      enabled:
        Boolean(target.targetId) &&
        Boolean(parentCommentId),
    },
  );

export function useInfiniteComments(
  target: CommentTarget,
  parentCommentId: string | null = null,
  limit = 10,
) {
  const {
    user,
    isReady,
    scope,
  } = useAccountScope();

  return useInfiniteQuery({
    queryKey: [
      ...scope,
      "comments",
      "infinite",
      target.targetType,
      target.targetId,
      parentCommentId,
      limit,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: ({ pageParam, signal }) =>
      getComments(
        {
          targetType: target.targetType,
          targetId: target.targetId,
        },
        {
          cursor: pageParam,
          limit,
          parentCommentId,
        },
        signal,
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled:
      isReady &&
      Boolean(user) &&
      Boolean(target.targetId),
  });
}
