import { z } from "zod";

export const setRepostSchema = z
  .object({
    reposted: z.boolean(),
  })
  .strict();

export const repostParamsSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export type SetRepostInput = z.infer<
  typeof setRepostSchema
>;
