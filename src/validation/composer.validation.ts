import { z } from "zod";

import {
  createQuestionSchema,
} from "./question.validation";

import {
  createPostSchema,
} from "./post.validation";

import { mergeContentTags } from "@/lib/hashtags";

import {
  VALIDATION_LIMITS,
} from "./common.validation";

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

export const composerSchema = z
  .discriminatedUnion("contentType", [
    doubtSchema,
    discussionSchema,
    suggestionSchema,
  ])
  .superRefine((input, context) => {
    const tags = mergeContentTags(
      input.tags,
      input.descriptionDocument,
    );

    if (
      tags.length >
      VALIDATION_LIMITS.questionTags
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tags"],
        message: `Use at most ${VALIDATION_LIMITS.questionTags} tags.`,
      });
    }

    if (
      input.contentType === "doubt" &&
      tags.length === 0
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tags"],
        message: "At least one tag is required.",
      });
    }
  });

export type ComposerInput = z.infer<
  typeof composerSchema
>;
