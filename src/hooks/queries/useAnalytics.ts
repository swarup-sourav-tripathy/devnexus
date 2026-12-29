"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import {
  getMyAnalytics,
} from "@/services/analytics.service";

export const useMyAnalytics = () =>
  useApiQuery(
    ["analytics", "me"],
    getMyAnalytics,
    {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
    },
  );
