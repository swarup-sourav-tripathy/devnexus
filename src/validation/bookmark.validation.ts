import { z } from "zod";
import { idSchema, paginationSchema } from "./common.validation";

export const contentTargetSchema = z
  .object({
    targetType: z.enum(["question", "post"]),
    targetId: idSchema,
  })
  .strict();

export const setBookmarkSchema = contentTargetSchema
  .extend({
    bookmarked: z.boolean(),
  })
  .strict();

export const bookmarkFiltersSchema = paginationSchema;
export type SetBookmarkInput = z.infer<typeof setBookmarkSchema>;
