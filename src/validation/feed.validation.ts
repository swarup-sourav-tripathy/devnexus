import { z } from "zod";

import { paginationSchema } from "./common.validation";
import { contentTypeSchema } from "./content.validation";

export const feedContentTypeSchema = z.union([
  contentTypeSchema,
  z.literal("all"),
]);

export const feedScopeSchema = z.enum([
  "personalized",
  "discover",
]);

export const feedQuerySchema = paginationSchema
  .extend({
    cursor: z.string().min(1).max(8192).optional(),

    contentType: feedContentTypeSchema.optional(),

    scope: feedScopeSchema.optional(),
  })
  .strict();

export type FeedQueryInput = z.infer<
  typeof feedQuerySchema
>;

export const feedCursorSchema = z
  .object({
    version: z.literal(1),

    userId: z.string().uuid(),

    contentType: feedContentTypeSchema,

    requestedScope: feedScopeSchema,

    resolvedScope: feedScopeSchema,

    limit: z.number().int().positive(),

    providerCursor: z.string().min(1).max(4096),
  })
  .strict();

export type FeedCursorInput = z.infer<
  typeof feedCursorSchema
>;