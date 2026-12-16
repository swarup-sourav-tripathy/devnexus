"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getConversations, getMessages } from "@/services/ai.service";
import type { Pagination } from "@/types/api";

export const useConversations = (filters: Pagination = {}, enabled = true) =>
  useApiQuery(
    ["conversations", filters],
    (signal) => getConversations(filters, signal),
    { enabled },
  );
export const useMessages = (
  id: string,
  filters: Pagination = {},
  enabled = true,
) =>
  useApiQuery(
    ["messages", id, filters],
    (signal) => getMessages(id, filters, signal),
    { enabled: enabled && Boolean(id) },
  );
