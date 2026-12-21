import { api, apiPath, idPath, json } from "@/lib/api-client";

import type {
  Profile,
  UpdateProfileInput,
  ProfileFilters,
  FollowResult,
  Page,
  Pagination,
} from "@/types/api";

export const getProfile = (id: string, signal?: AbortSignal) =>
  api<Profile>(`/api/profiles/${idPath(id)}`, { signal });

export const getMyProfile = (signal?: AbortSignal) =>
  api<Profile>("/api/profile", { signal });

export const getProfiles = (
  filters: ProfileFilters = {},
  signal?: AbortSignal,
) => api<Page<Profile>>(apiPath("/api/profiles", filters), { signal });

export const updateProfile = (input: UpdateProfileInput) =>
  api<Profile>("/api/profile", json("PATCH", input));

export const getFollowers = (
  id: string,
  filters: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Profile>>(
    apiPath(`/api/profiles/${idPath(id)}/followers`, filters),
    { signal },
  );

export const getFollowing = (
  id: string,
  filters: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Profile>>(
    apiPath(`/api/profiles/${idPath(id)}/following`, filters),
    { signal },
  );

export const followUser = ({
  id,
  following,
}: {
  id: string;
  following: boolean;
}) =>
  api<FollowResult>(
    `/api/profiles/${idPath(id)}/follow`,
    json("PUT", { following }),
  );
