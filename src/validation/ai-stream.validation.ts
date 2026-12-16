import { z } from "zod";
import { httpUrlSchema, idSchema } from "./common.validation";
import { codeArtifactSchema } from "./sandbox.validation";

// Response schema for the NDJSON stream contract from the earlier client ZIP.
const internalPathSchema = z
  .string()
  .min(1)
  .max(2_048)
  .refine(
    (value) =>
      value.startsWith("/") &&
      !value.startsWith("//") &&
      !/[\\\x00-\x1f\x7f]/.test(value),
    "Invalid internal link",
  );

export const citationSchema = z.object({
  title: z.string().trim().min(1).max(500),
  url: z.union([httpUrlSchema, internalPathSchema]),
  kind: z.enum(["community", "website", "web", "file"]),
});

export const aiMessageSchema = z.object({
  id: idSchema,
  role: z.enum(["user", "assistant"]),
  content: z.string().max(100_000),
  citations: z.array(citationSchema).max(50).optional(),
  artifact: codeArtifactSchema.optional(),
  createdAt: z.string().datetime({ offset: true }),
});

export const aiResultSchema = z.object({ message: aiMessageSchema });
export const supportResultSchema = z.object({
  content: z.string().max(100_000),
  citations: z.array(citationSchema).max(50),
});

const delta = z.object({
  type: z.literal("delta"),
  text: z.string().max(100_000),
});
const status = z.object({
  type: z.literal("status"),
  text: z.string().max(500),
});
const error = z.object({
  type: z.literal("error"),
  message: z.string().max(2_000),
});

export const aiStreamEventSchema = z.discriminatedUnion("type", [
  delta,
  status,
  error,
  z.object({ type: z.literal("done"), result: aiResultSchema }),
]);

export const supportStreamEventSchema = z.discriminatedUnion("type", [
  delta,
  status,
  error,
  z.object({ type: z.literal("done"), result: supportResultSchema }),
]);

export type ValidatedAIStreamEvent = z.infer<typeof aiStreamEventSchema>;
export type ValidatedSupportStreamEvent = z.infer<
  typeof supportStreamEventSchema
>;
