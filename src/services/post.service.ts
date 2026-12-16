import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Post,
  PostInput,
  Page,
  Pagination,
} from "@/types/api";

import type { PostCategory } from "@/types/content";

export interface PostFilters extends Pagination {
  authorId?: string;
  tag?: string;
  category?: PostCategory;
}

export const getPosts = (
  filters: PostFilters = {},
  signal?: AbortSignal
) =>
  api<Page<Post>>(
    apiPath("/api/posts", filters),
    { signal }
  );

export const getPost = (
  id: string,
  signal?: AbortSignal
) =>
  api<Post>(
    `/api/posts/${idPath(id)}`,
    { signal }
  );

export const createPost = (input: PostInput) =>
  api<Post>(
    "/api/posts",
    json("POST", input)
  );

export const updatePost = ({
  id,
  input,
}: {
  id: string;
  input: Partial<PostInput>;
}) =>
  api<Post>(
    `/api/posts/${idPath(id)}`,
    json("PATCH", input)
  );

export const deletePost = (id: string) =>
  api<void>(
    `/api/posts/${idPath(id)}`,
    json("DELETE")
  );

export const likePost = ({
  id,
  liked,
}: {
  id: string;
  liked: boolean;
}) =>
  api<Post>(
    `/api/posts/${idPath(id)}/like`,
    json("PUT", { liked })
  );
