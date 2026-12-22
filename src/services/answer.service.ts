import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Answer,
  AnswerInput,
  Page,
  Pagination,
  VoteResult,
} from "@/types/api";

export const getAnswers = (
  questionId: string,
  params: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Answer>>(
    apiPath(
      `/api/questions/${idPath(questionId)}/answers`,
      params,
    ),
    { signal },
  );

export const createAnswer = ({
  questionId,
  content,
  imageIds,
}: {
  questionId: string;
} & AnswerInput) =>
  api<Answer>(
    `/api/questions/${idPath(questionId)}/answers`,
    json("POST", {
      content,
      imageIds,
    }),
  );

export const updateAnswer = ({
  id,
  content,
  imageIds,
}: {
  id: string;
} & Partial<AnswerInput>) =>
  api<Answer>(
    `/api/answers/${idPath(id)}`,
    json("PATCH", {
      content,
      imageIds,
    }),
  );

export const deleteAnswer = (
  id: string,
) =>
  api<void>(
    `/api/answers/${idPath(id)}`,
    json("DELETE"),
  );

export const acceptAnswer = ({
  id,
  accepted,
}: {
  id: string;
  accepted: boolean;
}) =>
  api<Answer>(
    `/api/answers/${idPath(id)}/accept`,
    json("PUT", {
      accepted,
    }),
  );

export const voteAnswer = ({
  id,
  vote,
}: {
  id: string;
  vote: -1 | 0 | 1;
}) =>
  api<VoteResult>(
    `/api/answers/${idPath(id)}/vote`,
    json("PUT", {
      vote,
    }),
  );
