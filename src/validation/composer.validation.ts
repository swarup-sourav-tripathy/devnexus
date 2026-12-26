import { z } from "zod";

import {
  createQuestionSchema,
} from "./question.validation";

import {
  createPostSchema,
} from "./post.validation";

const doubtSchema = createQuestionSchema
  .pick({
    title: true,
    description: true,
    descriptionDocument: true,
    tags: true,
  })
  .extend({
    contentType: z.literal("doubt"),
  });

const postFields = {
  title: createPostSchema.shape.title,

  description: createPostSchema.shape.content,

  descriptionDocument:
    createPostSchema.shape.contentDocument,

  tags: createPostSchema.shape.tags,
};

const discussionSchema = z
  .object({
    ...postFields,
    contentType: z.literal("discussion"),
  })
  .strict();

const suggestionSchema = z
  .object({
    ...postFields,
    contentType: z.literal("suggestion"),
  })
  .strict();

export const composerSchema =
  z.discriminatedUnion("contentType", [
    doubtSchema,
    discussionSchema,
    suggestionSchema,
  ]);

export type ComposerInput = z.infer<
  typeof composerSchema
>;
