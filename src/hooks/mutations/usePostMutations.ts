"use client";

import { useApiMutation } from "@/hooks/query-helpers";

import {
  createPost,
  updatePost,
  deletePost,
  likePost,
} from "@/services/post.service";

import {
  updatePublishedContent,
  removeDeletedContent,
} from "@/lib/published-feed";

export const useCreatePost = () =>
  useApiMutation(
    createPost,
    [
      "posts",
      "tags",
      "feed",
      "profiles",
      "search",
      "analytics",
    ],
  );

export const useUpdatePost = () =>
  useApiMutation(
    updatePost,
    [
      "posts",
      "tags",
      "feed",
      "bookmarks",
      "search",
      "analytics",
    ],
    true,
    async (post, _, client, userId) => {
      if (userId) {
        await updatePublishedContent(
          client,
          userId,
          post,
        );
      }
    },
  );

export const useDeletePost = () =>
  useApiMutation(
    deletePost,
    [
      "posts",
      "feed",
      "comments",
      "bookmarks",
      "profiles",
      "search",
      "analytics",
    ],
    true,
    async (_, id, client, userId) => {
      if (userId) {
        await removeDeletedContent(
          client,
          userId,
          {
            targetType: "post",
            targetId: id,
          },
        );
      }
    },
  );

export const useLikePost = () =>
  useApiMutation(
    likePost,
    [
      "posts",
      "feed",
      "bookmarks",
      "search",
    ],
  );
