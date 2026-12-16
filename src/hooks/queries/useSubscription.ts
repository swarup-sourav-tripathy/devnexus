"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import {
  getSubscription,
  getPayments,
  getUsage,
} from "@/services/subscription.service";
import type { Pagination } from "@/types/api";

export const useSubscription = () =>
  useApiQuery(["subscription"], getSubscription);
export const usePayments = (filters: Pagination = {}) =>
  useApiQuery(["payments", filters], (signal) => getPayments(filters, signal));
export const useUsage = () => useApiQuery(["usage"], getUsage);
