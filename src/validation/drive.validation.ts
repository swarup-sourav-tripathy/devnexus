import { z } from "zod";
import {
  VALIDATION_LIMITS,
  hasPatch,
  idSchema,
  paginationSchema,
} from "./common.validation";

// Disallow path separators, traversal components, controls and common
// unsafe/reserved filenames. Prefer opaque storage keys generated server-side.
export const fileNameSchema = z
  .string()
  .min(1, "Name is required")
  .max(255)
  .refine(
    (name) =>
      name.trim() === name &&
      name !== "." &&
      name !== ".." &&
      !/[\\/:*?"<>|\x00-\x1f\x7f]/.test(name) &&
      !name.endsWith(".") &&
      !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) &&
      !["__proto__", "prototype", "constructor"].includes(name),
    "Invalid file or folder name",
  );

export const relativePathSchema = z
  .string()
  .min(1)
  .max(1_024)
  .refine((path) => {
    const segments = path.split("/");
    return (
      segments.length <= 20 &&
      segments.every((part) => fileNameSchema.safeParse(part).success)
    );
  }, "Invalid relative path");

const parentIdSchema = idSchema.nullable();

export const createFolderSchema = z
  .object({
    name: fileNameSchema,
    parentId: parentIdSchema,
  })
  .strict();

export const renameFileSchema = z.object({ name: fileNameSchema }).strict();
export const moveFileSchema = z.object({ parentId: parentIdSchema }).strict();
export const starFileSchema = z.object({ isStarred: z.boolean() }).strict();
export const trashFileSchema = z.object({ isTrash: z.boolean() }).strict();

// PATCH /api/files/:id
export const updateDriveItemSchema = z
  .object({
    name: fileNameSchema.optional(),
    parentId: parentIdSchema.optional(),
    isStarred: z.boolean().optional(),
    isTrash: z.boolean().optional(),
  })
  .strict()
  .refine(hasPatch, { message: "Provide at least one file operation" });

export const driveFiltersSchema = paginationSchema
  .extend({
    parentId: parentIdSchema.optional(),
    type: z.enum(["file", "folder"]).optional(),
    view: z.enum(["all", "starred", "trash"]).optional(),
    sortBy: z.enum(["name", "size", "createdAt", "updatedAt"]).optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  })
  .strict();

export const uploadMetadataSchema = z
  .object({
    parentId: parentIdSchema,
    relativePath: relativePathSchema.optional(),
  })
  .strict();

// Guard the File reference so importing the schema on the server is safe.
// Node 20+ / the browser provide File. File metadata is not proof of content.
const browserFileSchema = z.custom<File>(
  (value) => typeof File !== "undefined" && value instanceof File,
  { message: "Select a valid file" },
);

const publicImageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

// The plan argument on the SERVER must be read from your subscription DB,
// never taken from a client-supplied "plan" field. These are demo limits.
export function createUploadFileSchema(
  plan: "standard" | "premium",
  imagesOnly = false,
) {
  const maxBytes = imagesOnly
    ? plan === "premium"
      ? VALIDATION_LIMITS.premiumImageBytes
      : VALIDATION_LIMITS.standardImageBytes
    : plan === "premium"
      ? VALIDATION_LIMITS.premiumFileBytes
      : VALIDATION_LIMITS.standardFileBytes;

  const file = browserFileSchema.superRefine((value, ctx) => {
    if (value.size === 0 || value.size > maxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `File must be non-empty and at most ${maxBytes / (1024 * 1024)} MiB`,
      });
    }
    if (!fileNameSchema.safeParse(value.name).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid filename",
      });
    }
    if (imagesOnly && !publicImageMimeTypes.has(value.type)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a JPEG, PNG, WebP, GIF or AVIF image",
      });
    }
  });

  return uploadMetadataSchema
    .extend({ file })
    .strict()
    .superRefine((data, ctx) => {
      if (
        data.relativePath &&
        data.relativePath.split("/").at(-1) !== data.file.name
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["relativePath"],
          message: "Relative path must end with the filename",
        });
      }
    });
}

export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type UpdateDriveItemInput = z.infer<typeof updateDriveItemSchema>;
export type UploadFileInput = z.infer<
  ReturnType<typeof createUploadFileSchema>
>;
