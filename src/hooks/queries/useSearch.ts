"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import { search } from "@/services/search.service";

import type { SearchParams } from "@/types/api";

export const useSearch = (
  params: SearchParams,
  enabled = true
) =>
  useApiQuery(
    ["search", params],

    (signal) => search(params, signal),

    {
      enabled:
        enabled && params.q.trim().length > 0,

      authRequired: params.mode !== "keyword",

      retry: false,

      staleTime: 5 * 60_000,

      refetchOnWindowFocus: false,

      refetchOnReconnect: false,

      refetchOnMount: false,
    }
  );
