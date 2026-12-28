import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Comment,
  CommentTarget,
  CommentFilters,
  CommentInput,
  CommentPinInput,
  CommentVoteInput,
  Page,
} from "@/types/api";

export const getComments = (
  target: CommentTarget,
  filters: CommentFilters = {},
  signal?: AbortSignal,
) =>
  api<Page<Comment>>(
    apiPath("/api/comments", {
      ...target,
      ...filters,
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

export const pinComment = ({
  id,
  pinned,
}: CommentPinInput & {
  id: string;
}) =>
  api<Comment>(
    `/api/comments/${idPath(id)}/pin`,
    json("PUT", { pinned }),
  );

export const voteComment = ({
  id,
  vote,
}: CommentVoteInput & {
  id: string;
}) =>
  api<Comment>(
    `/api/comments/${idPath(id)}/vote`,
    json("PUT", { vote }),
  );
