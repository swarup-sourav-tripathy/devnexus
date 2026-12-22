import { z } from "zod";

import {
  VALIDATION_LIMITS,
  contentSchema,
  idSchema,
  paginationSchema,
} from "./common.validation";

const commentIdSchema = idSchema.transform(
  (id) => id.toLowerCase(),
);

export const commentTargetSchema = z
  .object({
    targetType: z.enum([
      "question",
      "answer",
      "post",
    ]),
    targetId: commentIdSchema,
    parentCommentId: commentIdSchema
      .nullable()
      .optional(),
  })
  .strict();

export const createCommentSchema =
  commentTargetSchema
    .extend({
      content: contentSchema(
        VALIDATION_LIMITS.commentContent,
      ),
    })
    .strict();

export const updateCommentSchema = z
  .object({
    content: contentSchema(
      VALIDATION_LIMITS.commentContent,
    ),
  })
  .strict();

export const commentFiltersSchema =
  paginationSchema
    .extend(commentTargetSchema.shape)
    .strict();

export const commentCursorSchema =
  commentTargetSchema
    .extend({
      id: commentIdSchema,
      parentCommentId:
        commentIdSchema.nullable(),
      createdAt: z.string().datetime({
        precision: 6,
      }),
    })
    .strict();

export type CommentTargetInput = z.infer<
  typeof commentTargetSchema
>;
export type CreateCommentInput = z.infer<
  typeof createCommentSchema
>;
export type UpdateCommentInput = z.infer<
  typeof updateCommentSchema
>;
export type CommentFiltersInput = z.infer<
  typeof commentFiltersSchema
>;
export type CommentCursorInput = z.infer<
  typeof commentCursorSchema
>;
