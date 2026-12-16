import { z } from "zod";
import {
  VALIDATION_LIMITS,
  hasPatch,
  httpUrlSchema,
  idSchema,
  requiredText,
  tagsSchema,
  usernameSchema,
} from "./common.validation";

// Only profile fields that the existing updateProfile() service accepts.
// Auth-owned fields (email verification, user ID, password, session, roles)
// never belong in a profile-update body.
const profileFields = z
  .object({
    displayName: requiredText(80).optional(),
    bio: z.string().trim().max(500).optional(),
    tags: tagsSchema(VALIDATION_LIMITS.profileTags).optional(),
    avatarUrl: httpUrlSchema.nullable().optional(),
  })
  .strict();

export const updateUserProfileSchema = profileFields.refine(hasPatch, {
  message: "Provide at least one profile field to update",
});
export const updateProfileSchema = updateUserProfileSchema;

// Optional extension for later: add these columns and API DTO fields first.
// null indicates removal. The API must verify any uploaded avatar ownership.
export const extendedProfileSchema = profileFields
  .extend({
    linkedinUrl: httpUrlSchema.nullable().optional(),
    websiteUrl: httpUrlSchema.nullable().optional(),
    twitterUrl: httpUrlSchema.nullable().optional(),
  })
  .refine(hasPatch, {
    message: "Provide at least one profile field to update",
  });

export const changeUsernameSchema = z
  .object({ username: usernameSchema })
  .strict();
export const followUserSchema = z.object({ following: z.boolean() }).strict();
export const profileParamsSchema = z.object({ id: idSchema }).strict();

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type ExtendedProfileInput = z.infer<typeof extendedProfileSchema>;
export type updateUserProfileSchemaType = UpdateUserProfileInput;
