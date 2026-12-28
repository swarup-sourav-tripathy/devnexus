"use client";

import {
  useInfiniteQuery,
} from "@tanstack/react-query";

import {
  useApiQuery,
  useAccountScope,
} from "@/hooks/query-helpers";

import {
  getAnswers,
  getAnswerById,
} from "@/services/answer.service";

import type { Pagination } from "@/types/api";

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

export const useAnswerById = (
  id: string,
  enabled = true,
) =>
  useApiQuery(
    ["answers", "detail", id],

    (signal) =>
      getAnswerById(id, signal),

    {
      enabled: enabled && Boolean(id),
    },
  );

export function useInfiniteAnswers(
  questionId: string,
  limit = 10,
) {
  const {
    user,
    isReady,
    scope,
  } = useAccountScope();

  return useInfiniteQuery({
    queryKey: [
      ...scope,
      "answers",
      questionId,
      "infinite",
      limit,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: ({ pageParam, signal }) =>
      getAnswers(
        questionId,
        {
          cursor: pageParam,
          limit,
        },
        signal,
      ),

    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,

    enabled:
      isReady &&
      Boolean(user) &&
      Boolean(questionId),
  });
}
