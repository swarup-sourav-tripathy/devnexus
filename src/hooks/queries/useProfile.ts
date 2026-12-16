"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import {
  getProfile,
  getMyProfile,
  getFollowers,
  getFollowing,
} from "@/services/user.service";
import type { Pagination } from "@/types/api";

export const useProfile = (id: string) =>
  useApiQuery(["profiles", "detail", id], (signal) => getProfile(id, signal), {
    authRequired: false,
    enabled: Boolean(id),
  });
export const useMyProfile = () => useApiQuery(["profiles", "me"], getMyProfile);
export const useFollowers = (id: string, filters: Pagination = {}) =>
  useApiQuery(
    ["profiles", "followers", id, filters],
    (signal) => getFollowers(id, filters, signal),
    { enabled: Boolean(id), authRequired: false },
  );
export const useFollowing = (id: string, filters: Pagination = {}) =>
  useApiQuery(
    ["profiles", "following", id, filters],
    (signal) => getFollowing(id, filters, signal),
    { enabled: Boolean(id), authRequired: false },
  );
