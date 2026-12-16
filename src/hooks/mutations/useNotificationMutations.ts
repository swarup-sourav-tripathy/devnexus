"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import {
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notification.service";

export const useMarkNotificationRead = () =>
  useApiMutation(markNotificationRead, ["notifications"]);
export const useMarkAllNotificationsRead = () =>
  useApiMutation(markAllNotificationsRead, ["notifications"]);
