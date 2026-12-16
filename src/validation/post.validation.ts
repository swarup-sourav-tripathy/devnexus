import { z } from "zod";

import {
  VALIDATION_LIMITS,
  contentSchema,
  hasPatch,
  idSchema,
  paginationSchema,
  requiredText,
  tagSchema,
  tagsSchema,
  uniqueIdsSchema,
} from "./common.validation";

import { postCategorySchema } from "./content.validation";

export const createPostSchema = z
  .object({
    title: requiredText(VALIDATION_LIMITS.postTitle),

    content: contentSchema(
      VALIDATION_LIMITS.postContent
    ),

    category: postCategorySchema,

    tags: tagsSchema(
      VALIDATION_LIMITS.questionTags
    ),

    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const updatePostSchema = createPostSchema
  .partial()
  .refine(hasPatch, {
    message: "Provide at least one field to update",
  });

export const postDraftSchema = z
  .object({
    title: z.string().max(VALIDATION_LIMITS.postTitle),

    content: z
      .string()
      .max(VALIDATION_LIMITS.postContent),

    category: postCategorySchema,

    tags: tagsSchema(
      VALIDATION_LIMITS.questionTags
    ),

    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const likePostSchema = z
  .object({
    liked: z.boolean(),
  })
  .strict();

export const postFiltersSchema = paginationSchema
  .extend({
    authorId: idSchema.optional(),

    tag: tagSchema.optional(),

    category: postCategorySchema.optional(),
  })
  .strict();

export type CreatePostInput = z.infer<
  typeof createPostSchema
>;

export type UpdatePostInput = z.infer<
  typeof updatePostSchema
>;

export type PostDraftInput = z.infer<
  typeof postDraftSchema
>;