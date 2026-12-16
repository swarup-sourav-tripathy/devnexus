"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import {
  getComments,
  getCommentReplies,
} from "@/services/comment.service";

import type {
  CommentTarget,
  CommentFilters,
  Pagination,
} from "@/types/api";

export const useComments = (
  target: CommentTarget,
  filters: CommentFilters = {}
) =>
  useApiQuery(
    ["comments", target, filters],

    (signal) =>
      getComments(
        target,
        filters,
        signal
      ),

    {
      authRequired: false,

      enabled:
        Boolean(target.targetId) &&
        (
          filters.parentCommentId === undefined ||
          Boolean(filters.parentCommentId)
        ),
    }
  );

export const useCommentReplies = (
  target: CommentTarget,
  parentCommentId: string,
  params: Pagination = {},
  enabled = true
) =>
  useApiQuery(
    [
      "comments",
      target,
      {
        ...params,
        parentCommentId,
      },
    ],

    (signal) =>
      getCommentReplies(
        target,
        parentCommentId,
        params,
        signal
      ),

    {
      authRequired: false,

      enabled:
        enabled &&
        Boolean(target.targetId) &&
        Boolean(parentCommentId),
    }
  );