import { api, apiPath, idPath, json } from "@/lib/api-client";
import type {
  Page,
  Question,
  QuestionInput,
  QuestionFilters,
  QuestionViewResult,
  VoteResult,
} from "@/types/api";

export const getQuestions = (
  filters: QuestionFilters = {},
  signal?: AbortSignal,
) => api<Page<Question>>(apiPath("/api/questions", filters), { signal });
export const getQuestionById = (id: string, signal?: AbortSignal) =>
  api<Question>(`/api/questions/${idPath(id)}`, { signal });
export const incrementQuestionView = (id: string) =>
  api<QuestionViewResult>(`/api/questions/${idPath(id)}/view`, json("POST"));
export const createQuestion = (input: QuestionInput) =>
  api<Question>("/api/questions", json("POST", input));
export const updateQuestion = ({
  id,
  input,
}: {
  id: string;
  input: Partial<QuestionInput>;
}) => api<Question>(`/api/questions/${idPath(id)}`, json("PATCH", input));
export const deleteQuestion = (id: string) =>
  api<void>(`/api/questions/${idPath(id)}`, json("DELETE"));
export const voteQuestion = ({ id, vote }: { id: string; vote: -1 | 0 | 1 }) =>
  api<VoteResult>(`/api/questions/${idPath(id)}/vote`, json("PUT", { vote }));
