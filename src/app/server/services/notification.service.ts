import "server-only";

import {
  and,
  desc,
  eq,
  isNull,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  notifications,
  profiles,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import {
  notificationCursorSchema,
  type NotificationCursorInput,
  type NotificationFiltersInput,
} from "@/validation/notification.validation";

import type {
  Notification,
  NotificationUnreadCount,
  Page,
} from "@/types/api";

type QueryReader = Pick<typeof db, "select">;

function notificationSelection() {
  return {
    id: notifications.id,
    actorId: notifications.actorId,
    kind: notifications.kind,
    message: notifications.message,
    link: notifications.link,
    read: sql<boolean>`(${notifications.readAt} IS NOT NULL)`,
    readAt: sql<string | null>`
      to_char(
        ${notifications.readAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    createdAt: sql<string>`
      to_char(
        ${notifications.createdAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    actor: {
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    },
  };
}

function normalizeNotificationLink(link: string | null): string | null {
  if (!link) return null;
  if (
    !link.startsWith("/") ||
    link.startsWith("//") ||
    /[\u0000-\u001f\u007f\\]/.test(link)
  ) return null;
  try {
    const base = "https://devnexus.invalid";
    const url = new URL(link, base);
    if (url.origin !== base) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

function normalizeNotification(notification: Notification): Notification {
  return {
    ...notification,
    link: normalizeNotificationLink(notification.link),
  };
}

async function readNotification(
  connection: QueryReader,
  notificationId: string,
  userId: string,
): Promise<Notification> {
  const [notification] = await connection
    .select(notificationSelection())
    .from(notifications)
    .leftJoin(profiles, eq(notifications.actorId, profiles.id))
    .where(and(
      eq(notifications.id, notificationId),
      eq(notifications.userId, userId),
    ))
    .limit(1);
  if (!notification) {
    throw new ApiError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
  }
  return normalizeNotification(notification);
}

function decodeNotificationCursor(value: string): NotificationCursorInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));
  } catch {
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }
  return validate(notificationCursorSchema, parsed);
}

function encodeNotificationCursor(
  notification: Notification,
  filters: NotificationFiltersInput,
): string {
  const cursor: NotificationCursorInput = {
    id: notification.id,
    createdAt: notification.createdAt,
    status: filters.status ?? "all",
  };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function listNotifications(
  userId: string,
  filters: NotificationFiltersInput,
): Promise<Page<Notification>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const status = filters.status ?? "all";
  const conditions: SQL[] = [eq(notifications.userId, userId)];
  if (status === "unread") {
    conditions.push(isNull(notifications.readAt));
  }
  if (status === "read") {
    conditions.push(isNotNull(notifications.readAt));
  }
  if (filters.cursor) {
    const cursor = decodeNotificationCursor(filters.cursor);
    if (cursor.status !== status) {
      throw new ApiError(400, "Cursor does not match the current notification filter", "INVALID_CURSOR");
    }
    conditions.push(sql`
      (${notifications.createdAt}, ${notifications.id}) <
      (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)
    `);
  }
  const rows = await db
    .select(notificationSelection())
    .from(notifications)
    .leftJoin(profiles, eq(notifications.actorId, profiles.id))
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(limit + 1);
  const normalizedRows = rows.map(normalizeNotification);
  return paginate(normalizedRows, limit, (notification) =>
    encodeNotificationCursor(notification, filters),
  );
}

export async function getUnreadNotificationCount(
  userId: string,
): Promise<NotificationUnreadCount> {
  const [result] = await db
    .select({ unreadCount: sql<number>`COUNT(*)::int` })
    .from(notifications)
    .where(and(
      eq(notifications.userId, userId),
      isNull(notifications.readAt),
    ));
  return { unreadCount: result?.unreadCount ?? 0 };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<Notification> {
  return db.transaction(async (tx) => {
    const [notification] = await tx
      .update(notifications)
      .set({
        readAt: sql`COALESCE(${notifications.readAt}, NOW())`,
      })
      .where(and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId),
      ))
      .returning({ id: notifications.id });
    if (!notification) {
      throw new ApiError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
    }
    return readNotification(tx, notification.id, userId);
  });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await db.update(notifications).set({
    readAt: new Date(),
  }).where(and(
    eq(notifications.userId, userId),
    isNull(notifications.readAt),
  ));
}
