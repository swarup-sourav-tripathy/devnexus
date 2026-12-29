"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import { createAnswer } from "@/services/answer.service";

export const useCreateAnswer = () =>
  useApiMutation(createAnswer, [
    "answers",
    "questions",
    "feed",
    "profiles",
    "search",
    "analytics",
  ]);
