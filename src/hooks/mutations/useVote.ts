"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { voteQuestion } from "@/services/question.service";

export const useVote = () =>
  useApiMutation(voteQuestion, ["questions", "feed", "bookmarks", "search"]);
