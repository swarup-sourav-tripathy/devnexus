"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import {
  createPost,
  updatePost,
  deletePost,
  likePost,
} from "@/services/post.service";

export const useCreatePost = () =>
  useApiMutation(createPost, ["posts", "feed", "profiles", "search"]);
export const useUpdatePost = () =>
  useApiMutation(updatePost, ["posts", "feed", "bookmarks", "search"]);
export const useDeletePost = () =>
  useApiMutation(deletePost, [
    "posts",
    "feed",
    "comments",
    "bookmarks",
    "profiles",
    "search",
  ]);
export const useLikePost = () =>
  useApiMutation(likePost, ["posts", "feed", "bookmarks", "search"]);
