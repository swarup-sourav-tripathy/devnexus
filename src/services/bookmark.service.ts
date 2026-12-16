import { api, apiPath, json } from "@/lib/api-client";
import type { Bookmark, ContentTarget, Page, Pagination } from "@/types/api";

export const getBookmarks = (params: Pagination = {}, signal?: AbortSignal) =>
  api<Page<Bookmark>>(apiPath("/api/bookmarks", params), { signal });
export const setBookmark = (input: ContentTarget & { bookmarked: boolean }) =>
  api<{ bookmarked: boolean }>("/api/bookmarks", json("PUT", input));
