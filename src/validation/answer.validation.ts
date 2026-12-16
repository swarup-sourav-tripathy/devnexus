import { z } from "zod";

import {
  VALIDATION_LIMITS,
  contentSchema,
  idSchema,
  uniqueIdsSchema,
  hasPatch,
} from "./common.validation";

import { voteQuestionSchema } from "./question.validation";

export const createAnswerSchema = z
  .object({
    content: contentSchema(
      VALIDATION_LIMITS.answerContent
    ),

    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const createAnswerInputSchema =
  createAnswerSchema.extend({
    questionId: idSchema,
  });

export const updateAnswerSchema =
  createAnswerSchema.partial().refine(hasPatch, {
    message: "Provide at least one field to update",
  });

export const answerDraftSchema = z
  .object({
    content: z
      .string()
      .max(VALIDATION_LIMITS.answerContent),

    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const acceptAnswerSchema = z
  .object({
    accepted: z.boolean(),
  })
  .strict();

export const voteAnswerSchema = voteQuestionSchema;

export type CreateAnswerInput = z.infer<
  typeof createAnswerInputSchema
>;

export type UpdateAnswerInput = z.infer<
  typeof updateAnswerSchema
>;

export type AnswerDraftInput = z.infer<
  typeof answerDraftSchema
>;