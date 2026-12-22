"use client";

import {
  useApiQuery,
} from "@/hooks/query-helpers";

import {
  getAnswers,
} from "@/services/answer.service";

import type {
  Pagination,
} from "@/types/api";

export const useAnswers = (
  questionId: string,
  filters: Pagination = {},
) =>
  useApiQuery(
    ["answers", questionId, filters],
    (signal) =>
      getAnswers(
        questionId,
        filters,
        signal,
      ),
    {
      enabled: Boolean(questionId),
    },
  );
