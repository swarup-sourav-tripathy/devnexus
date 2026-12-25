import {
  api,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  ContentTarget,
  RepostInput,
  RepostResult,
} from "@/types/api";

export type RepostMutationInput =
  ContentTarget & RepostInput;

export const setContentRepost = ({
  targetType,
  targetId,
  reposted,
}: RepostMutationInput) => {
  const resource =
    targetType === "question"
      ? "questions"
      : "posts";

  return api<RepostResult>(
    `/api/${resource}/${idPath(targetId)}/repost`,
    json("PUT", { reposted }),
  );
};
