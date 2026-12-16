"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getQuestions, getQuestionById } from "@/services/question.service";
import type { QuestionFilters } from "@/types/api";

export const useQuestions = (filters: QuestionFilters = {}) =>
  useApiQuery(
    ["questions", "list", filters],
    (signal) => getQuestions(filters, signal),
    { authRequired: false },
  );
export const useQuestion = (id: string) =>
  useApiQuery(
    ["questions", "detail", id],
    (signal) => getQuestionById(id, signal),
    { authRequired: false, enabled: Boolean(id) },
  );
