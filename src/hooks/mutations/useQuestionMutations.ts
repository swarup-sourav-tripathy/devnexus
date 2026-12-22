"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { updateQuestion, deleteQuestion, incrementQuestionView } from "@/services/question.service";

export const useUpdateQuestion = () =>
  useApiMutation(updateQuestion, ["questions", "tags", "feed", "search", "bookmarks"]);
export const useDeleteQuestion = () =>
  useApiMutation(deleteQuestion, [
    "questions",
    "answers",
    "comments",
    "feed",
    "search",
    "bookmarks",
    "profiles",
  ]);
export const useIncrementQuestionView = () =>
  useApiMutation(incrementQuestionView, ["questions"]);
