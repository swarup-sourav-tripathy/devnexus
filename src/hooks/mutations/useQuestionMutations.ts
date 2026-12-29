"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import {
  updateQuestion,
  deleteQuestion,
  incrementQuestionView,
} from "@/services/question.service";

import {
  updatePublishedContent,
  removeDeletedContent,
} from "@/lib/published-feed";

export const useUpdateQuestion = () =>
  useApiMutation(
    updateQuestion,
    [
      "questions",
      "tags",
      "feed",
      "search",
      "bookmarks",
    ],
    true,
    async (question, _, client, userId) => {
      if (userId) {
        await updatePublishedContent(
          client,
          userId,
          question,
        );
      }
    },
  );

export const useDeleteQuestion = () =>
  useApiMutation(
    deleteQuestion,
    [
      "questions",
      "answers",
      "comments",
      "feed",
      "search",
      "bookmarks",
      "profiles",
      "analytics",
    ],
    true,
    async (_, id, client, userId) => {
      if (userId) {
        await removeDeletedContent(
          client,
          userId,
          {
            targetType: "question",
            targetId: id,
          },
        );
      }
    },
  );

export const useIncrementQuestionView = () =>
  useApiMutation(
    incrementQuestionView,
    ["questions"],
  );
