"use client";

import {
  useApiQuery,
} from "@/hooks/query-helpers";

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
