import { z } from "zod";

import {
  idSchema,
  paginationSchema,
} from "./common.validation";

export const notificationStatusSchema = z.enum([
  "all",
  "unread",
  "read",
]);

export const notificationFiltersSchema =
  paginationSchema
    .extend({
      status: notificationStatusSchema.optional(),
    })
    .strict();

export const markNotificationReadSchema = z
  .object({
    read: z.literal(true),
  })
  .strict();

export const notificationCursorSchema = z
  .object({
    id: idSchema,
    createdAt: z.string().datetime({
      precision: 6,
    }),
    status: notificationStatusSchema,
  })
  .strict();

export type NotificationFiltersInput = z.infer<
  typeof notificationFiltersSchema
>;
export type MarkNotificationReadInput = z.infer<
  typeof markNotificationReadSchema
>;
export type NotificationCursorInput = z.infer<
  typeof notificationCursorSchema
>;
