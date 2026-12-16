"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getPlaygrounds, getPlayground } from "@/services/ai.service";
import type { Pagination } from "@/types/api";

export const usePlaygrounds = (filters: Pagination = {}, enabled = true) =>
  useApiQuery(
    ["playgrounds", filters],
    (signal) => getPlaygrounds(filters, signal),
    { enabled },
  );
export const usePlayground = (id: string, enabled = true) =>
  useApiQuery(
    ["playgrounds", "detail", id],
    (signal) => getPlayground(id, signal),
    { enabled: enabled && Boolean(id) },
  );
