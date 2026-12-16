import { z } from "zod";

import {
  CONTENT_TYPES,
  POST_CATEGORIES,
} from "@/types/content";

export const contentTypeSchema = z.enum(CONTENT_TYPES);

export const postCategorySchema = z.enum(
  POST_CATEGORIES
);