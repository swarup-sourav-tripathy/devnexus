import { z } from "zod";
import { paginationSchema } from "./common.validation";

export const notificationFiltersSchema = paginationSchema;
export const markNotificationReadSchema = z
  .object({ read: z.literal(true) })
  .strict();
