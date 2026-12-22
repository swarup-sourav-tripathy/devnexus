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
  CommentFilters,
  Page,
} from "@/types/api";

export const getComments = (
  target: CommentTarget,
  params: CommentFilters = {},
  signal?: AbortSignal,
) =>
  api<Page<Comment>>(
    apiPath("/api/comments", {
      ...target,
      ...params,
    }),
    { signal },
  );

export const createComment = (
  input: CommentInput,
) =>
  api<Comment>(
    "/api/comments",
    json("POST", input),
  );

export const updateComment = ({
  id,
  content,
}: {
  id: string;
  content: string;
}) =>
  api<Comment>(
    `/api/comments/${idPath(id)}`,
    json("PATCH", { content }),
  );

export const deleteComment = (
  id: string,
) =>
  api<void>(
    `/api/comments/${idPath(id)}`,
    json("DELETE"),
  );
