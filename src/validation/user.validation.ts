import { z } from "zod";

import {
  VALIDATION_LIMITS,
  hasPatch,
  httpUrlSchema,
  idSchema,
  displayNameSchema,
  tagsSchema,
  tagSchema,
  usernameSchema,
  paginationSchema,
} from "./common.validation";

const profileFields = z
  .object({
    displayName: displayNameSchema.optional(),

    bio: z.string().trim().max(500).optional(),

    tags: tagsSchema(
      VALIDATION_LIMITS.profileTags,
    ).optional(),

    avatarUrl: httpUrlSchema.nullable().optional(),

    linkedinUrl: httpUrlSchema.nullable().optional(),

    websiteUrl: httpUrlSchema.nullable().optional(),

    twitterUrl: httpUrlSchema.nullable().optional(),
  })
  .strict();

// Full profile validation contract.
// Avatar support is retained for future ImageKit integration.

export const updateUserProfileSchema = profileFields.refine(
  hasPatch,
  {
    message: "Provide at least one profile field to update",
  },
);

export const updateProfileSchema = updateUserProfileSchema;

export const extendedProfileSchema = updateUserProfileSchema;

// Current community phase: avatar changes are not allowed.

export const communityProfileUpdateSchema = profileFields
  .omit({
    avatarUrl: true,
  })
  .refine(hasPatch, {
    message: "Provide at least one profile field to update",
  });

// Reserved for future username-change functionality.

export const changeUsernameSchema = z
  .object({
    username: usernameSchema,
  })
  .strict();

// Follow / unfollow request.

export const followUserSchema = z
  .object({
    following: z.boolean(),
  })
  .strict();

// Dynamic route parameters.

export const profileParamsSchema = z
  .object({
    id: idSchema.transform((id) => id.toLowerCase()),
  })
  .strict();

// Profile and follow-list pagination.

export const profilePaginationSchema = paginationSchema
  .extend({
    cursor: idSchema.optional(),
  })
  .strict();

// Developer discovery filters.

export const profileListQuerySchema = profilePaginationSchema
  .extend({
    q: z.string().trim().min(1).max(80).optional(),

    tag: tagSchema.optional(),
  })
  .strict();

// Available tags and autocomplete.

export const tagListQuerySchema = paginationSchema
  .extend({
    cursor: tagSchema.optional(),

    q: z.string().trim().min(1).max(35).optional(),
  })
  .strict();

// Inferred types.

export type UpdateUserProfileInput = z.infer<
  typeof updateUserProfileSchema
>;

export type ExtendedProfileInput = UpdateUserProfileInput;

export type CommunityProfileUpdateInput = z.infer<
  typeof communityProfileUpdateSchema
>;

export type FollowUserInput = z.infer<
  typeof followUserSchema
>;

export type ProfilePaginationInput = z.infer<
  typeof profilePaginationSchema
>;

export type ProfileListQueryInput = z.infer<
  typeof profileListQuerySchema
>;

export type TagListQueryInput = z.infer<
  typeof tagListQuerySchema
>;

export const developerRecommendationQuerySchema = z
  .object({
    mode: z.enum([
      "for-you",
      "top-contributors",
    ]),

    limit: paginationSchema.shape.limit,
  })
  .strict();

export type DeveloperRecommendationQueryInput =
  z.infer<
    typeof developerRecommendationQuerySchema
  >;

// Compatibility with existing imports.

export type updateUserProfileSchemaType =
  UpdateUserProfileInput;
