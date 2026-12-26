import { z } from "zod";

import {
  VALIDATION_LIMITS,
  contentSchema,
  idSchema,
  hasPatch,
  paginationSchema,
  uniqueIdsSchema,
} from "./common.validation";
import {
  richTextDocumentSchema,
} from "./rich-text.validation";

import {
  voteQuestionSchema,
} from "./question.validation";

export const createAnswerSchema = z
  .object({
    content: contentSchema(
      VALIDATION_LIMITS.answerContent,
    ),

    contentDocument: richTextDocumentSchema(
      VALIDATION_LIMITS.answerContent,
    ).optional(),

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

const attachmentsAllowed = (input: {
  imageIds?: string[];
}) => !input.imageIds?.length;

export const communityCreateAnswerSchema =
  createAnswerSchema.refine(attachmentsAllowed, {
    message: "Image attachments are currently unavailable",
    path: ["imageIds"],
  });

export const communityUpdateAnswerSchema =
  updateAnswerSchema.refine(attachmentsAllowed, {
    message: "Image attachments are currently unavailable",
    path: ["imageIds"],
  });

export const acceptAnswerSchema = z
  .object({
    accepted: z.boolean(),
  })
  .strict();

export const voteAnswerSchema =
  voteQuestionSchema;

export const answerFiltersSchema =
  paginationSchema;

export const answerCursorSchema = z
  .object({
    id: idSchema,
    questionId: idSchema,
    accepted: z.boolean(),
    votes: z.number()
      .int()
      .min(-2147483648)
      .max(2147483647),
    createdAt: z.string().datetime({
      precision: 6,
    }),
  })
  .strict();

export type CreateAnswerBody = z.infer<
  typeof createAnswerSchema
>;
export type CreateAnswerInput = z.infer<
  typeof createAnswerInputSchema
>;
export type UpdateAnswerInput = z.infer<
  typeof updateAnswerSchema
>;
export type AcceptAnswerInput = z.infer<
  typeof acceptAnswerSchema
>;
export type VoteAnswerInput = z.infer<
  typeof voteAnswerSchema
>;
export type AnswerFiltersInput = z.infer<
  typeof answerFiltersSchema
>;
export type AnswerCursorInput = z.infer<
  typeof answerCursorSchema
>;
