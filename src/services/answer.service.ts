import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Answer,
  AnswerInput,
  UpdateAnswerInput,
  Page,
  Pagination,
  VoteResult,
} from "@/types/api";

export const getAnswers = (
  questionId: string,
  filters: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Answer>>(
    apiPath(
      `/api/questions/${idPath(questionId)}/answers`,
      filters,
    ),
    { signal },
  );

export const getAnswerById = (
  id: string,
  signal?: AbortSignal,
) =>
  api<Answer>(
    `/api/answers/${idPath(id)}`,
    { signal },
  );

export const createAnswer = ({
  questionId,
  ...input
}: AnswerInput & {
  questionId: string;
}) =>
  api<Answer>(
    `/api/questions/${idPath(questionId)}/answers`,
    json("POST", input),
  );

export const updateAnswer = ({
  id,
  ...input
}: UpdateAnswerInput & {
  id: string;
}) =>
  api<Answer>(
    `/api/answers/${idPath(id)}`,
    json("PATCH", input),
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
    json("PUT", { accepted }),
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
    json("PUT", { vote }),
  );
