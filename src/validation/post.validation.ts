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
import {
  richTextDocumentSchema,
} from "./rich-text.validation";

const categorySchema = z.enum([
  "discussion",
  "suggestion",
]);

export const createPostSchema = z
  .object({
    category: categorySchema,
    title: requiredText(
      VALIDATION_LIMITS.postTitle,
    ),
    content: contentSchema(
      VALIDATION_LIMITS.postContent,
    ),

    contentDocument: richTextDocumentSchema(
      VALIDATION_LIMITS.postContent,
    ).optional(),

    tags: tagsSchema(
      VALIDATION_LIMITS.questionTags,
    ),
    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const updatePostSchema =
  createPostSchema.partial().refine(hasPatch, {
    message: "Provide at least one field to update",
  });

const attachmentsAllowed = (input: {
  imageIds?: string[];
}) => !input.imageIds?.length;

export const communityCreatePostSchema =
  createPostSchema.refine(attachmentsAllowed, {
    message: "Image attachments are currently unavailable",
    path: ["imageIds"],
  });

export const communityUpdatePostSchema =
  updatePostSchema.refine(attachmentsAllowed, {
    message: "Image attachments are currently unavailable",
    path: ["imageIds"],
  });

export const postSortSchema = z.enum([
  "newest",
  "popular",
]);

export const postFiltersSchema = paginationSchema
  .extend({
    authorId: idSchema.optional(),
    tag: tagSchema.optional(),
    category: categorySchema.optional(),
    sort: postSortSchema.optional(),
  })
  .strict();

export const postCursorSchema = z
  .object({
    id: idSchema,
    createdAt: z.string().datetime({
      precision: 6,
    }),
    likeCount: z.number()
      .int()
      .min(0)
      .max(2147483647),
    sort: postSortSchema,
    authorId: idSchema.optional(),
    tag: tagSchema.optional(),
    category: categorySchema.optional(),
  })
  .strict();

export const likePostSchema = z
  .object({
    liked: z.boolean(),
  })
  .strict();

export type CreatePostInput = z.infer<
  typeof createPostSchema
>;
export type UpdatePostInput = z.infer<
  typeof updatePostSchema
>;
export type PostFiltersInput = z.infer<
  typeof postFiltersSchema
>;
export type PostCursorInput = z.infer<
  typeof postCursorSchema
>;
export type LikePostInput = z.infer<
  typeof likePostSchema
>;
