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

export const createQuestionSchema = z
  .object({
    title: requiredText(
      VALIDATION_LIMITS.questionTitle,
      5,
    ),

    description: contentSchema(
      VALIDATION_LIMITS.questionDescription,
    ),

    descriptionDocument: richTextDocumentSchema(
      VALIDATION_LIMITS.questionDescription,
    ).optional(),

    tags: tagsSchema(
      VALIDATION_LIMITS.questionTags,
      1,
    ),

    imageIds: uniqueIdsSchema(10).optional(),
  })
  .strict();

export const publishQuestionSchema = createQuestionSchema;

export const updateQuestionSchema = createQuestionSchema
  .partial()
  .refine(hasPatch, {
    message: "Provide at least one field to update",
  });

const attachmentsAllowed = (input: { imageIds?: string[] }) => !input.imageIds?.length;
export const communityCreateQuestionSchema = createQuestionSchema.refine(attachmentsAllowed, {
  message: "Image attachments are currently unavailable", path: ["imageIds"],
});
export const communityUpdateQuestionSchema = updateQuestionSchema.refine(attachmentsAllowed, {
  message: "Image attachments are currently unavailable", path: ["imageIds"],
});

export const questionSortSchema = z.enum(["newest", "popular", "unanswered"]);

// For explicitly saving/reading an unfinished draft, not publishing it.
export const questionDraftSchema = z
  .object({
    title: z.string().max(VALIDATION_LIMITS.questionTitle),
    description: z.string().max(VALIDATION_LIMITS.questionDescription),
    tags: tagsSchema(VALIDATION_LIMITS.questionTags),
  })
  .strict();

export const questionFiltersSchema = paginationSchema
  .extend({
    tag: tagSchema.optional(),
    authorId: idSchema.optional(),
    sort: questionSortSchema.optional(),
  })
  .strict();

export const questionCursorSchema = z.object({
  id: idSchema,
  createdAt: z.string().datetime({ precision: 6 }),
  votes: z.number().int().min(-2147483648).max(2147483647),
  sort: questionSortSchema,
  tag: tagSchema.optional(),
  authorId: idSchema.optional(),
}).strict();

export const voteQuestionSchema = z
  .object({
    vote: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
  })
  .strict();

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type QuestionDraftInput = z.infer<typeof questionDraftSchema>;
export type QuestionFiltersInput = z.infer<typeof questionFiltersSchema>;
export type QuestionCursorInput = z.infer<typeof questionCursorSchema>;
export type VoteQuestionInput = z.infer<typeof voteQuestionSchema>;
export type publishQuestionSchemaType = CreateQuestionInput;
export type updateQuestionSchemaType = UpdateQuestionInput;

// Use this explicitly only if a legacy form still uses snake_case fields.
// Never accept user_id, votes, views, answers or author email in a create DTO.
export const legacyQuestionFormSchema = z
  .object({
    question_title: createQuestionSchema.shape.title,
    question_description: createQuestionSchema.shape.description,
    tags: createQuestionSchema.shape.tags,
    imageIds: createQuestionSchema.shape.imageIds,
  })
  .strict();

export function legacyQuestionToInput(
  input: z.infer<typeof legacyQuestionFormSchema>,
): CreateQuestionInput {
  return createQuestionSchema.parse({
    title: input.question_title,
    description: input.question_description,
    tags: input.tags,
    imageIds: input.imageIds,
  });
}
