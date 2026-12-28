"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import {
  updateProfile,
  followUser,
} from "@/services/user.service";

import {
  publishedFeedKey,
  type PendingPublication,
} from "@/lib/published-feed";

export const useUpdateProfile = () =>
  useApiMutation(
    updateProfile,
    [
      "profiles",
      "tags",
      "questions",
      "posts",
      "answers",
      "comments",
      "feed",
    ],
    true,
    (profile, _, client, userId) => {
      if (
        !userId ||
        profile.id !== userId
      ) {
        return;
      }

      client.setQueryData(
        ["account", userId, "profiles", "me"],
        profile,
      );

      client.setQueryData(
        [
          "account",
          userId,
          "profiles",
          "detail",
          profile.id,
        ],
        profile,
      );

      client.setQueryData<PendingPublication[]>(
        publishedFeedKey(userId),
        (previous) =>
          previous?.map((entry) => ({
            ...entry,

            item: {
              ...entry.item,

              author: {
                id: profile.id,
                username: profile.username,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
              },
            },
          })),
      );
    },
  );

export const useFollowUser = () =>
  useApiMutation(
    followUser,
    ["profiles", "feed"],
  );
