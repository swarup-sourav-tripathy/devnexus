"use client";

import { useApiQuery } from "@/hooks/query-helpers";

import { getTags } from "@/services/tag.service";

import type { TagFilters } from "@/types/api";

export const useTags = (filters: TagFilters = {}) =>
  useApiQuery(["tags", filters], (signal) => getTags(filters, signal), {
    staleTime: 5 * 60 * 1000,
  });
