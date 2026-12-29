import { z } from "zod";

import {
  idSchema,
  paginationSchema,
} from "./common.validation";

export const contentTargetSchema = z
  .object({
    targetType: z.enum([
      "question",
      "post",
    ]),
    targetId: idSchema,
  })
  .strict();

export const setBookmarkSchema =
  contentTargetSchema
    .extend({
      bookmarked: z.boolean(),
    })
    .strict();

const bookmarkContentTypeSchema = z.enum([
  "all",
  "doubt",
  "discussion",
  "suggestion",
]);

const bookmarkSearchSchema = z
  .string()
  .trim()
  .min(1)
  .max(100);

const bookmarkSortSchema = z.enum([
  "newest",
  "oldest",
]);

export const bookmarkFiltersSchema =
  paginationSchema
    .extend({
      contentType:
        bookmarkContentTypeSchema.optional(),

      q: bookmarkSearchSchema.optional(),

      sort: bookmarkSortSchema.optional(),
    })
    .strict();

export const bookmarkCursorSchema = z
  .object({
    id: idSchema,
    createdAt: z.string().datetime({
      precision: 6,
    }),
    contentType: bookmarkContentTypeSchema,
    q: bookmarkSearchSchema.optional(),
    sort: bookmarkSortSchema.default("newest"),
  })
  .strict();

export type SetBookmarkInput = z.infer<
  typeof setBookmarkSchema
>;
export type BookmarkFiltersInput = z.infer<
  typeof bookmarkFiltersSchema
>;
export type BookmarkCursorInput = z.infer<
  typeof bookmarkCursorSchema
>;
