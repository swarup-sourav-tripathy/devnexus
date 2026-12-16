"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { updateProfile, followUser } from "@/services/user.service";

export const useUpdateProfile = () =>
  useApiMutation(updateProfile, [
    "profiles",
    "posts",
    "questions",
    "feed",
    "answers",
    "comments",
  ]);
export const useFollowUser = () =>
  useApiMutation(followUser, ["profiles", "feed"]);
