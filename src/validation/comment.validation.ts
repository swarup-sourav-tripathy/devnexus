import { z } from "zod";

import {
  VALIDATION_LIMITS,
  contentSchema,
  idSchema,
  paginationSchema,
} from "./common.validation";

export const commentTargetSchema = z
  .object({
    targetType: z.enum([
      "post",
      "question",
      "answer",
    ]),

    targetId: idSchema,
  })
  .strict();

export const createCommentSchema =
  commentTargetSchema
    .extend({
      content: contentSchema(
        VALIDATION_LIMITS.commentContent
      ),

      parentCommentId: idSchema
        .nullable()
        .optional(),
    })
    .strict();

export const updateCommentSchema = z
  .object({
    content: contentSchema(
      VALIDATION_LIMITS.commentContent
    ),
  })
  .strict();

export const commentFiltersSchema =
  paginationSchema
    .extend({
      ...commentTargetSchema.shape,

      parentCommentId: idSchema.optional(),
    })
    .strict();

export type CreateCommentInput = z.infer<
  typeof createCommentSchema
>;

export type UpdateCommentInput = z.infer<
  typeof updateCommentSchema
>;

export type CommentFiltersInput = z.infer<
  typeof commentFiltersSchema
>;