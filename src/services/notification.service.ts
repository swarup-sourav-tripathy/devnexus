import { api, apiPath, idPath, json } from "@/lib/api-client";
import type { Notification, Page, Pagination } from "@/types/api";
export const getNotifications = (
  params: Pagination = {},
  signal?: AbortSignal,
) => api<Page<Notification>>(apiPath("/api/notifications", params), { signal });
export const markNotificationRead = (id: string) =>
  api<Notification>(
    `/api/notifications/${idPath(id)}`,
    json("PATCH", { read: true }),
  );
export const markAllNotificationsRead = () =>
  api<void>("/api/notifications/read-all", json("POST"));
