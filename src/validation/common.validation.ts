import { z } from "zod";

// Application policy defaults. Keep synced with backend limits and plan settings.
export const VALIDATION_LIMITS = {
  questionTitle: 160,
  questionDescription: 20_000,
  postTitle: 160,
  postContent: 20_000,
  answerContent: 20_000,
  commentContent: 2_000,
  questionTags: 5,
  profileTags: 15,
  attachments: 20,
  pageSize: 50,
  prompt: 12_000,
  codeFiles: 50,
  codeFileCharacters: 100_000,
  totalCodeCharacters: 500_000,
  standardFileBytes: 5 * 1024 * 1024,
  premiumFileBytes: 20 * 1024 * 1024,
  standardImageBytes: 5 * 1024 * 1024,
  premiumImageBytes: 10 * 1024 * 1024,
} as const;

// Use UUIDs for internal Supabase/Drizzle records. Provider IDs (Razorpay,
// ImageKit, Stream) may have other formats and use separate validation.
export const idSchema = z.string().uuid("Invalid ID");
export const idParamsSchema = z.object({ id: idSchema }).strict();

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email("Please enter a valid email address");
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Use only letters, numbers and underscores");

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2_048)
  .url("Invalid URL")
  .refine(
    (url) => /^https?:\/\//i.test(url),
    "Only HTTP and HTTPS URLs are allowed",
  );

export const requiredText = (max: number, min = 1) =>
  z.string().trim().min(min, `Enter at least ${min} character(s)`).max(max);

export const displayNameSchema = requiredText(80);

// Preserve editor/code whitespace. Reject empty plain strings.
// Rich text still needs format-aware validation/sanitization on the server.
export const contentSchema = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => value.trim().length > 0, "Content is required");

// Normalize tags to match the draft store. Support .NET, C++, C#, Node.js, etc.
export const tagSchema = z
  .string()
  .trim()
  .min(1, "Tag is required")
  .max(35)
  .regex(
    /^[a-zA-Z0-9][a-zA-Z0-9+#._-]*$|^\.[a-zA-Z0-9][a-zA-Z0-9+#._-]*$/,
    "Invalid tag",
  )
  .transform((tag) => tag.toLowerCase());

export const tagsSchema = (max: number, min = 0) =>
  z
    .array(tagSchema)
    .min(min)
    .max(max)
    .refine(
      (tags) => new Set(tags).size === tags.length,
      "Duplicate tags are not allowed",
    );

export const uniqueIdsSchema = (max: number) =>
  z
    .array(idSchema)
    .max(max)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Duplicate IDs are not allowed",
    );

export const hasPatch = (value: Record<string, unknown>) =>
  Object.values(value).some((item) => item !== undefined);

// Supports URLSearchParams strings without coercing blank strings or booleans.
export const pageLimitSchema = z.preprocess(
  (value) =>
    typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value,
  z.number().int().min(1).max(VALIDATION_LIMITS.pageSize),
);

export const paginationSchema = z
  .object({
    cursor: z.string().min(1).max(2_048).optional(),
    limit: pageLimitSchema.optional(),
  })
  .strict();

export type PaginationInput = z.infer<typeof paginationSchema>;
