import "server-only";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

import type { User } from "@supabase/supabase-js";

import { db } from "@/db";
import { profiles } from "@/db/schema";

import {
  usernameSchema,
  displayNameSchema,
} from "@/validation/common.validation";

import { enqueueInitialProfileSync } from "@/app/server/jobs/profile-sync";

export async function ensureProfile(user: User) {
  if (!user.email_confirmed_at) {
    throw new Error("Email is not verified");
  }

  const [existingProfile] = await db
    .select({
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
    })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (existingProfile) {
    return existingProfile;
  }

  const metadata = user.user_metadata;

  // Email signup supplies username.
  // GitHub OAuth normally supplies user_name.
  const usernameCandidates = [
    metadata?.username,
    metadata?.user_name,
    metadata?.preferred_username,
  ];

  const fallbackUsername =
    `user_${user.id.replace(/-/g, "").slice(0, 25)}`;

  let preferredUsername = fallbackUsername;

  for (const candidate of usernameCandidates) {
    const parsed = usernameSchema.safeParse(candidate);

    if (parsed.success) {
      preferredUsername = parsed.data;
      break;
    }
  }

  const displayNameCandidates = [
    metadata?.displayName,
    metadata?.full_name,
    metadata?.name,
  ];

  let displayName = preferredUsername;

  for (const candidate of displayNameCandidates) {
    const parsed = displayNameSchema.safeParse(candidate);

    if (parsed.success) {
      displayName = parsed.data;
      break;
    }
  }

  const candidates = [
    preferredUsername,
    fallbackUsername,
    `user_${randomUUID().replace(/-/g, "").slice(0, 25)}`,
  ];

  for (const username of new Set(candidates)) {
    const profile = await db.transaction(async (tx) => {
      const [createdProfile] = await tx
        .insert(profiles)
        .values({
          id: user.id,
          username,
          displayName,
        })
        .onConflictDoNothing()
        .returning({
          id: profiles.id,
          username: profiles.username,
          displayName: profiles.displayName,
        });

      if (createdProfile) {
        await enqueueInitialProfileSync(
          tx,
          createdProfile.id,
        );

        return createdProfile;
      }

      // Handle concurrent profile initialization.
      const [existing] = await tx
        .select({
          id: profiles.id,
          username: profiles.username,
          displayName: profiles.displayName,
        })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      return existing ?? null;
    });

    if (profile) {
      return profile;
    }
  }

  throw new Error("Unable to initialize profile");
}
