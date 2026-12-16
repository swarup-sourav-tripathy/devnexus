"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { updateQuestion, deleteQuestion } from "@/services/question.service";

export const useUpdateQuestion = () =>
  useApiMutation(updateQuestion, ["questions", "feed", "search", "bookmarks"]);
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
