import { z } from "zod";

export const createConversationSchema = z
  .object({
    recipientId: z
      .string()
      .uuid("Invalid recipient ID")
      .transform((id) => id.toLowerCase()),
  })
  .strict();

export type CreateConversationInput = z.infer<
  typeof createConversationSchema
>;
