"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import {
  createComment,
  replyToComment,
  updateComment,
  deleteComment,
} from "@/services/comment.service";

export const useCreateComment = () =>
  useApiMutation(createComment, [
    "comments",
    "posts",
    "questions",
    "answers",
    "feed",
  ]);

export const useReplyToComment = () =>
  useApiMutation(replyToComment, [
    "comments",
    "posts",
    "questions",
    "answers",
    "feed",
  ]);

export const useUpdateComment = () =>
  useApiMutation(updateComment, [
    "comments",
    "feed",
  ]);

export const useDeleteComment = () =>
  useApiMutation(deleteComment, [
    "comments",
    "posts",
    "questions",
    "answers",
    "feed",
  ]);