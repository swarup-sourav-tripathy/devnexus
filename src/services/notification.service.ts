import {
  api,
  apiPath,
  idPath,
  json,
} from "@/lib/api-client";

import type {
  Notification,
  NotificationFilters,
  NotificationUnreadCount,
  Page,
} from "@/types/api";

export const getNotifications = (
  params: NotificationFilters = {},
  signal?: AbortSignal,
) =>
  api<Page<Notification>>(
    apiPath(
      "/api/notifications",
      params,
    ),
    { signal },
  );

export const getUnreadNotificationCount = (
  signal?: AbortSignal,
) =>
  api<NotificationUnreadCount>(
    "/api/notifications/unread-count",
    { signal },
  );

export const markNotificationRead = (
  id: string,
) =>
  api<Notification>(
    `/api/notifications/${idPath(id)}`,
    json("PATCH", {
      read: true,
    }),
  );

export const markAllNotificationsRead =
  () =>
    api<void>(
      "/api/notifications/read-all",
      json("POST"),
    );
