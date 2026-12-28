"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useAccountScope } from "@/hooks/query-helpers";

import {
  getProfile,
  getMyProfile,
  getProfiles,
  getFollowers,
  getFollowing,
  getDeveloperRecommendations,
} from "@/services/user.service";

import type { Pagination, ProfileFilters } from "@/types/api";
import type {
  DeveloperRecommendationMode,
} from "@/types/api";

export const useProfile = (id: string) =>
  useApiQuery(["profiles", "detail", id], (signal) => getProfile(id, signal), {
    enabled: Boolean(id),
  });

export const useMyProfile = () => useApiQuery(["profiles", "me"], getMyProfile);

export const useProfiles = (filters: ProfileFilters = {}) =>
  useApiQuery(["profiles", "list", filters], (signal) =>
    getProfiles(filters, signal),
  );

export const useFollowers = (id: string, filters: Pagination = {}) =>
  useApiQuery(
    ["profiles", "followers", id, filters],
    (signal) => getFollowers(id, filters, signal),
    {
      enabled: Boolean(id),
    },
  );

export const useFollowing = (id: string, filters: Pagination = {}) =>
  useApiQuery(
    ["profiles", "following", id, filters],
    (signal) => getFollowing(id, filters, signal),
    {
      enabled: Boolean(id),
    },
  );

export type ProfileDiscoveryFilters = Pick<
  ProfileFilters,
  "q" | "tag"
>;

export type ProfileListSource =
  | {
      kind: "directory";
      filters: ProfileDiscoveryFilters;
    }
  | {
      kind: "followers" | "following";
      profileId: string;
    };

export function useInfiniteProfiles(
  source: ProfileListSource,
  limit = 20,
) {
  const { user, isReady, scope } =
    useAccountScope();

  return useInfiniteQuery({
    queryKey: [
      ...scope,
      "profiles",
      "infinite",
      source,
      limit,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: ({ pageParam, signal }) => {
      const filters = {
        cursor: pageParam,
        limit,
      };

      switch (source.kind) {
        case "directory":
          return getProfiles(
            {
              ...filters,
              ...source.filters,
            },
            signal,
          );

        case "followers":
          return getFollowers(
            source.profileId,
            filters,
            signal,
          );

        case "following":
          return getFollowing(
            source.profileId,
            filters,
            signal,
          );
      }
    },

    getNextPageParam: (page) =>
      page.nextCursor ?? undefined,

    enabled:
      isReady &&
      Boolean(user) &&
      (source.kind === "directory" ||
        Boolean(source.profileId)),
  });
}

export const useDeveloperRecommendations = (
  mode: DeveloperRecommendationMode,
) =>
  useApiQuery(
    [
      "profiles",
      "recommendations",
      mode,
    ],

    (signal) =>
      getDeveloperRecommendations(
        mode,
        signal,
      ),

    {
      staleTime: 60_000,

      refetchOnWindowFocus: false,

      retry: false,
    },
  );
