import { z } from "zod";

import {
  idSchema,
  paginationSchema,
  requiredText,
  tagSchema,
} from "./common.validation";

export const searchModeSchema = z.enum([
  "keyword",
  "semantic",
  "hybrid",
]);

const searchContentTypeSchema = z.enum([
  "all",
  "doubt",
  "discussion",
  "suggestion",
]);

export const searchSchema = paginationSchema
  .extend({
    q: requiredText(500).refine(
      (value) => !value.includes("\u0000"),
      "Invalid search query",
    ),
    mode: searchModeSchema.default("keyword"),
    contentType: searchContentTypeSchema.optional(),
    tag: tagSchema.optional(),
  })
  .strict();

export const searchCursorSchema = z
  .object({
    fingerprint: z.string().regex(
      /^[a-f0-9]{64}$/,
      "Invalid search fingerprint",
    ),
    targetType: z.enum([
      "question",
      "post",
    ]),
    targetId: idSchema,
    score: z.number()
      .int()
      .min(0)
      .max(1_000_000),
    createdAt: z.string().datetime({
      precision: 6,
    }),
  })
  .strict();

export type SearchInput = z.infer<
  typeof searchSchema
>;
export type SearchCursorInput = z.infer<
  typeof searchCursorSchema
>;
