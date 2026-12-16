import { z } from "zod";
import { VALIDATION_LIMITS, idSchema, requiredText } from "./common.validation";
import { relativePathSchema } from "./drive.validation";

export const codeArtifactSchema = z
  .object({
    // Structural check only; the executor must allowlist supported runtimes.
    language: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .regex(/^[a-zA-Z0-9+#._-]+$/),
    files: z.record(
      relativePathSchema,
      z.string().max(VALIDATION_LIMITS.codeFileCharacters),
    ),
    entryFile: relativePathSchema,
  })
  .strict()
  .superRefine((artifact, ctx) => {
    const entries = Object.entries(artifact.files);
    if (entries.length === 0 || entries.length > VALIDATION_LIMITS.codeFiles) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["files"],
        message: `Provide 1–${VALIDATION_LIMITS.codeFiles} code files`,
      });
    }
    if (
      entries.reduce((sum, [, code]) => sum + code.length, 0) >
      VALIDATION_LIMITS.totalCodeCharacters
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["files"],
        message: "Total code size exceeds the limit",
      });
    }
    if (
      !Object.prototype.hasOwnProperty.call(artifact.files, artifact.entryFile)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["entryFile"],
        message: "Entry file must exist in files",
      });
    }
  });

export const executeCodeSchema = codeArtifactSchema;
export const savePlaygroundSchema = z
  .object({
    title: requiredText(160),
    artifact: codeArtifactSchema,
  })
  .strict();
export const savePlaygroundInputSchema = savePlaygroundSchema.extend({
  id: idSchema.optional(),
});

export type CodeArtifactInput = z.infer<typeof codeArtifactSchema>;
export type SavePlaygroundInput = z.infer<typeof savePlaygroundInputSchema>;
