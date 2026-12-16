import { z } from "zod";
import {
  VALIDATION_LIMITS,
  idSchema,
  requiredText,
  uniqueIdsSchema,
} from "./common.validation";

export const conversationTitleSchema = z
  .object({
    title: requiredText(160),
  })
  .strict();
export const createConversationSchema = conversationTitleSchema;
export const renameConversationSchema = conversationTitleSchema;

export const aiRequestSchema = z
  .object({
    conversationId: idSchema,
    prompt: requiredText(VALIDATION_LIMITS.prompt),
    attachmentIds: uniqueIdsSchema(VALIDATION_LIMITS.attachments).default([]),
  })
  .strict();

// Website support bot has no private file attachments, tool instructions or
// premium reasoning settings. History is untrusted user input.
const supportHistoryMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: requiredText(VALIDATION_LIMITS.prompt),
  })
  .strict();

export const supportRequestSchema = z
  .object({
    prompt: requiredText(VALIDATION_LIMITS.prompt),
    history: z.array(supportHistoryMessageSchema).max(12).default([]),
  })
  .strict()
  .refine(
    (data) =>
      data.history.reduce((sum, item) => sum + item.content.length, 0) <=
      48_000,
    { path: ["history"], message: "Support history exceeds the context limit" },
  );

export type AIRequestInput = z.input<typeof aiRequestSchema>;
export type ValidatedAIRequest = z.output<typeof aiRequestSchema>;
export type SupportRequestInput = z.input<typeof supportRequestSchema>;
export type ValidatedSupportRequest = z.output<typeof supportRequestSchema>;
