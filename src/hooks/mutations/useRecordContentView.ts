"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  useAccountScope,
  useApiMutation,
} from "@/hooks/query-helpers";

import {
  incrementQuestionView,
} from "@/services/question.service";

import {
  incrementPostView,
} from "@/services/post.service";

import type { ContentTarget } from "@/types/api";

export function useRecordContentView(
  target: ContentTarget,
  enabled = true,
) {
  const { user, isReady } = useAccountScope();

  const {
    targetType,
    targetId,
  } = target;

  const lastAttempt = useRef<string | null>(
    null,
  );

  const { mutate } = useApiMutation(
    (input: ContentTarget) =>
      input.targetType === "question"
        ? incrementQuestionView(input.targetId)
        : incrementPostView(input.targetId),
    [
      targetType === "question"
        ? "questions"
        : "posts",
      "feed",
    ],
  );

  const userId = user?.id;

  useEffect(() => {
    if (
      !enabled ||
      !isReady ||
      !userId ||
      !targetId
    ) {
      return;
    }

    const key =
      `${userId}:${targetType}:${targetId}`;

    if (lastAttempt.current === key) {
      return;
    }

    lastAttempt.current = key;

    mutate({
      targetType,
      targetId,
    });
  }, [
    enabled,
    isReady,
    userId,
    targetType,
    targetId,
    mutate,
  ]);
}
