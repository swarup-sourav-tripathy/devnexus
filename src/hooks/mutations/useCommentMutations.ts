"use client";

import {
  useApiMutation,
} from "@/hooks/query-helpers";

import {
  createComment,
  updateComment,
  deleteComment,
  pinComment,
  voteComment,
} from "@/services/comment.service";

export const useCreateComment = () =>
  useApiMutation(
    createComment,
    [
      "comments",
      "posts",
      "questions",
      "answers",
      "feed",
      "bookmarks",
      "analytics",
    ],
  );

export const useUpdateComment = () =>
  useApiMutation(
    updateComment,
    [
      "comments",
      "feed",
    ],
  );

export const useDeleteComment = () =>
  useApiMutation(
    deleteComment,
    [
      "comments",
      "posts",
      "questions",
      "answers",
      "feed",
      "bookmarks",
      "analytics",
    ],
  );

export const usePinComment = () =>
  useApiMutation(
    pinComment,
    ["comments"],
  );

export const useVoteComment = () =>
  useApiMutation(
    voteComment,
    ["comments"],
  );
