"use client";

import {
  useApiQuery,
} from "@/hooks/query-helpers";

import {
  getNotifications,
  getUnreadNotificationCount,
} from "@/services/notification.service";

import type {
  NotificationFilters,
} from "@/types/api";

export const useNotifications = (
  filters: NotificationFilters = {},
  enabled = true,
) =>
  useApiQuery(
    ["notifications", "list", filters],
    (signal) =>
      getNotifications(
        filters,
        signal,
      ),
    {
      enabled,
      staleTime: 0,
      refetchOnWindowFocus: true,
      refetchOnMount: true,
      refetchInterval: 30_000,
      refetchIntervalInBackground: false,
    },
  );

export const useUnreadNotificationCount =
  () =>
    useApiQuery(
      ["notifications", "unread-count"],
      getUnreadNotificationCount,
      {
        staleTime: 15_000,
        refetchInterval: 30_000,
        refetchOnWindowFocus: true,
        refetchIntervalInBackground: false,
      },
    );
