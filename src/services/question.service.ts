import { api, apiPath, idPath, json } from "@/lib/api-client";
import type {
  Page,
  Question,
  QuestionInput,
  QuestionFilters,
  VoteResult,
} from "@/types/api";
import {
  createQuestionSchema,
  updateQuestionSchema,
  voteQuestionSchema,
} from "@/validation/question.validation";

export const getQuestions = (
  filters: QuestionFilters = {},
  signal?: AbortSignal,
) => api<Page<Question>>(apiPath("/api/questions", filters), { signal });
export const getQuestionById = (id: string, signal?: AbortSignal) =>
  api<Question>(`/api/questions/${idPath(id)}`, { signal });
export const createQuestion = (input: QuestionInput) =>
  api<Question>("/api/questions", json("POST", createQuestionSchema.parse(input)));
export const updateQuestion = ({
  id,
  input,
}: {
  id: string;
  input: Partial<QuestionInput>;
}) => api<Question>(`/api/questions/${idPath(id)}`, json("PATCH", updateQuestionSchema.parse(input)));
export const deleteQuestion = (id: string) =>
  api<void>(`/api/questions/${idPath(id)}`, json("DELETE"));
export const voteQuestion = ({ id, vote }: { id: string; vote: -1 | 0 | 1 }) =>
  api<VoteResult>(`/api/questions/${idPath(id)}/vote`, json("PUT", voteQuestionSchema.parse({ vote })));
