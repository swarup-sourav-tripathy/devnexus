"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { createQuestion } from "@/services/question.service";

export const useCreateQuestion = () =>
  useApiMutation(createQuestion, ["questions", "tags", "feed", "profiles", "search", "analytics"]);
