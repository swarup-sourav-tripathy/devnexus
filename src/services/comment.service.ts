import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Comment,
  CommentTarget,
  CommentInput,
  UpdateCommentInput,
  CommentFilters,
  Page,
  Pagination,
} from "@/types/api";

// No parentCommentId: fetch top-level comments.
// With parentCommentId: fetch direct replies.

export const getComments = (
  target: CommentTarget,
  filters: CommentFilters = {},
  signal?: AbortSignal
) =>
  api<Page<Comment>>(
    apiPath("/api/comments", {
      ...target,
      ...filters,
    }),
    { signal }
  );

export const getCommentReplies = (
  target: CommentTarget,
  parentCommentId: string,
  params: Pagination = {},
  signal?: AbortSignal
) =>
  getComments(
    target,
    {
      ...params,
      parentCommentId,
    },
    signal
  );

export const createComment = (
  input: CommentInput
) =>
  api<Comment>(
    "/api/comments",
    json("POST", input)
  );

export const replyToComment = (
  input: CommentInput & {
    parentCommentId: string;
  }
) => createComment(input);

export const updateComment = ({
  id,
  ...input
}: UpdateCommentInput & { id: string }) =>
  api<Comment>(
    `/api/comments/${idPath(id)}`,
    json("PATCH", input)
  );

export const deleteComment = (id: string) =>
  api<void>(
    `/api/comments/${idPath(id)}`,
    json("DELETE")
  );