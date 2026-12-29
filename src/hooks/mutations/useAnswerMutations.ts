"use client";

import {
  useApiMutation,
} from "@/hooks/query-helpers";

import {
  updateAnswer,
  deleteAnswer,
  acceptAnswer,
  voteAnswer,
} from "@/services/answer.service";

export const useUpdateAnswer = () =>
  useApiMutation(
    updateAnswer,
    [
      "answers",
      "questions",
      "feed",
      "search",
    ],
  );

export const useDeleteAnswer = () =>
  useApiMutation(
    deleteAnswer,
    [
      "answers",
      "questions",
      "comments",
      "feed",
      "profiles",
      "search",
      "analytics",
    ],
  );

export const useAcceptAnswer = () =>
  useApiMutation(
    acceptAnswer,
    [
      "answers",
      "questions",
      "feed",
      "search",
      "bookmarks",
      "analytics",
    ],
  );

export const useVoteAnswer = () =>
  useApiMutation(
    voteAnswer,
    [
      "answers",
      "questions",
      "feed",
      "search",
    ],
  );
