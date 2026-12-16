"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getNotifications } from "@/services/notification.service";
import type { Pagination } from "@/types/api";

export const useNotifications = (filters: Pagination = {}) =>
  useApiQuery(["notifications", filters], (signal) =>
    getNotifications(filters, signal),
  );
