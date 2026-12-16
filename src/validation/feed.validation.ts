import { z } from "zod";

import { paginationSchema } from "./common.validation";
import { contentTypeSchema } from "./content.validation";

export const feedQuerySchema = paginationSchema
  .extend({
    contentType: contentTypeSchema.optional(),
  })
  .strict();

export type FeedQueryInput = z.infer<
  typeof feedQuerySchema
>;