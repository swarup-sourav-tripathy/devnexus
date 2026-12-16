import { z } from "zod";

import {
  paginationSchema,
  requiredText,
  tagSchema,
} from "./common.validation";

import { contentTypeSchema } from "./content.validation";

export const searchModeSchema = z.enum([
  "keyword",
  "semantic",
  "hybrid",
]);

export const searchSchema = paginationSchema
  .extend({
    q: requiredText(500),

    mode: searchModeSchema.default("keyword"),

    tag: tagSchema.optional(),

    contentType: contentTypeSchema.optional(),
  })
  .strict();

export type SearchInput = z.infer<typeof searchSchema>;