import "server-only";

import { randomUUID } from "node:crypto";

import {
  and,
  or,
  asc,
  eq,
  gt,
  inArray,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  profileTags,
  tags,
  follows,
  notifications,
  outboxJobs,
} from "@/db/schema";

import { ApiError } from "../utils/api-error";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import type {
  CommunityProfileUpdateInput,
  ProfilePaginationInput,
  ProfileListQueryInput,
} from "@/validation/user.validation";

import type {
  Profile,
  Page,
  FollowResult,
} from "@/types/api";


// Shared profile selection

function profileSelection(viewerId: string) {
  return {
    id: profiles.id,
    username: profiles.username,
    displayName: profiles.displayName,
    bio: profiles.bio,
    avatarUrl: profiles.avatarUrl,
    linkedinUrl: profiles.linkedinUrl,
    websiteUrl: profiles.websiteUrl,
    twitterUrl: profiles.twitterUrl,

    tags: sql<string[]>`
      COALESCE(
        (
          SELECT jsonb_agg(t.name ORDER BY t.name)
          FROM ${profileTags} AS pt
          INNER JOIN ${tags} AS t
            ON pt.tag_id = t.id
          WHERE pt.user_id = "profiles"."id"
        ),
        '[]'::jsonb
      )
    `,

    followerCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${follows}
        WHERE ${follows.followingId} = ${profiles.id}
      )
    `,

    followingCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${follows}
        WHERE ${follows.followerId} = ${profiles.id}
      )
    `,

    viewerFollowing: sql<boolean>`
      EXISTS (
        SELECT 1
        FROM ${follows}
        WHERE ${follows.followerId} = ${viewerId}
        AND ${follows.followingId} = ${profiles.id}
      )
    `,
  };
}


// Check profile existence

async function ensureProfileExists(id: string) {
  const [profile] = await db
    .select({
      id: profiles.id,
    })
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);

  if (!profile) {
    throw new ApiError(
      404,
      "Profile not found",
      "PROFILE_NOT_FOUND",
    );
  }
}


// Get individual profile

export async function findProfileById(
  id: string,
  viewerId: string = id,
): Promise<Profile> {
  const [profile] = await db
    .select(profileSelection(viewerId))
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);

  if (!profile) {
    throw new ApiError(
      404,
      "Profile not found",
      "PROFILE_NOT_FOUND",
    );
  }

  return profile;
}

export async function findProfilesByIds(
  ids: string[],
  viewerId: string,
): Promise<Profile[]> {
  if (!ids.length) {
    return [];
  }

  return db
    .select(profileSelection(viewerId))
    .from(profiles)
    .where(inArray(profiles.id, ids));
}

// Shared profile pagination

async function queryProfiles(
  viewerId: string,
  filters: ProfilePaginationInput,
  conditions: SQL[] = [],
): Promise<Page<Profile>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;

  const rows = await db
    .select(profileSelection(viewerId))
    .from(profiles)
    .where(
      and(
        ...conditions,

        filters.cursor
          ? gt(profiles.id, filters.cursor)
          : undefined,
      ),
    )
    .orderBy(asc(profiles.id))
    .limit(limit + 1);

  return paginate(
    rows,
    limit,
    (profile) => profile.id,
  );
}

// Browse developer profiles

export async function listProfiles(
  viewerId: string,
  filters: ProfileListQueryInput,
): Promise<Page<Profile>> {
  const conditions: SQL[] = [];

  const { q, tag } = filters;

  if (q) {
    conditions.push(
      sql`
        (
          strpos(
            lower(${profiles.username}),
            lower(${q})
          ) > 0

          OR

          strpos(
            lower(${profiles.displayName}),
            lower(${q})
          ) > 0
        )
      `,
    );
  }

  if (tag) {
    conditions.push(
      sql`
        EXISTS (
          SELECT 1
          FROM ${profileTags}
          INNER JOIN ${tags}
            ON ${profileTags.tagId} = ${tags.id}
          WHERE ${profileTags.userId} = ${profiles.id}
          AND ${tags.name} = ${tag}
        )
      `,
    );
  }

  const searchCondition = or(...conditions);

  return queryProfiles(
    viewerId,
    filters,
    searchCondition ? [searchCondition] : [],
  );
}

// Update own profile and interests

export async function updateProfileById(
  userId: string,
  input: CommunityProfileUpdateInput,
): Promise<Profile> {
  await db.transaction(async (tx) => {
    const [updatedProfile] = await tx
      .update(profiles)
      .set({
        displayName: input.displayName,

        bio:
          input.bio === ""
            ? null
            : input.bio,

        linkedinUrl: input.linkedinUrl,
        websiteUrl: input.websiteUrl,
        twitterUrl: input.twitterUrl,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId))
      .returning({
        id: profiles.id,
      });

    if (!updatedProfile) {
      throw new ApiError(
        404,
        "Profile not found",
        "PROFILE_NOT_FOUND",
      );
    }

    if (input.tags !== undefined) {
      const tagNames = [...input.tags].sort();

      // Create tags that do not already exist.

      if (tagNames.length > 0) {
        await tx
          .insert(tags)
          .values(
            tagNames.map((name) => ({
              name,
            })),
          )
          .onConflictDoNothing({
            target: tags.name,
          });
      }

      // Remove existing user-tag relationships.

      await tx
        .delete(profileTags)
        .where(
          eq(profileTags.userId, userId),
        );

      // Create updated user-tag relationships.

      if (tagNames.length > 0) {
        const selectedTags = await tx
          .select({
            id: tags.id,
          })
          .from(tags)
          .where(
            inArray(tags.name, tagNames),
          );

        await tx.insert(profileTags).values(
          selectedTags.map((tag) => ({
            userId,

            tagId: tag.id,
          })),
        );
      }
    }

    // Future Stream user/profile synchronization.

    await tx.insert(outboxJobs).values({
      kind: "stream.profile.sync",

      dedupeKey: `stream.profile.sync:${userId}:${randomUUID()}`,

      payload: {
        userId,
      },
    });
  });

  return findProfileById(userId, userId);
}

// Get followers

export async function listFollowers(
  profileId: string,
  viewerId: string,
  filters: ProfilePaginationInput,
): Promise<Page<Profile>> {
  await ensureProfileExists(profileId);

  return queryProfiles(
    viewerId,
    filters,
    [
      sql`
        EXISTS (
          SELECT 1
          FROM ${follows}
          WHERE ${follows.followerId} = ${profiles.id}
          AND ${follows.followingId} = ${profileId}
        )
      `,
    ],
  );
}

// Get following

export async function listFollowing(
  profileId: string,
  viewerId: string,
  filters: ProfilePaginationInput,
): Promise<Page<Profile>> {
  await ensureProfileExists(profileId);

  return queryProfiles(
    viewerId,
    filters,
    [
      sql`
        EXISTS (
          SELECT 1
          FROM ${follows}
          WHERE ${follows.followingId} = ${profiles.id}
          AND ${follows.followerId} = ${profileId}
        )
      `,
    ],
  );
}

// Follow / Unfollow

export async function setFollowStatus(
  userId: string,
  targetUserId: string,
  following: boolean,
): Promise<FollowResult> {
  if (
    userId.toLowerCase() ===
    targetUserId.toLowerCase()
  ) {
    throw new ApiError(
      400,
      "You cannot follow yourself",
      "SELF_FOLLOW_NOT_ALLOWED",
    );
  }

  return db.transaction(async (tx) => {
    // Serialize follow mutations by the acting user.

    const [currentUser] = await tx
      .select({
        id: profiles.id,
      })
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1)
      .for("no key update");

    if (!currentUser) {
      throw new ApiError(
        404,
        "Your profile was not found",
        "PROFILE_NOT_FOUND",
      );
    }

    const [targetUser] = await tx
      .select({
        id: profiles.id,
      })
      .from(profiles)
      .where(
        eq(profiles.id, targetUserId),
      )
      .limit(1)
      .for("key share");

    if (!targetUser) {
      throw new ApiError(
        404,
        "Target profile not found",
        "PROFILE_NOT_FOUND",
      );
    }

    let changed = false;

    if (following) {
      const [createdFollow] = await tx
        .insert(follows)
        .values({
          followerId: userId,

          followingId: targetUserId,
        })
        .onConflictDoNothing({
          target: [
            follows.followerId,
            follows.followingId,
          ],
        })
        .returning({
          followerId: follows.followerId,
        });

      if (createdFollow) {
        changed = true;

        // Notify only when a new follow is created.

        await tx.insert(notifications).values({
          userId: targetUserId,

          actorId: userId,

          kind: "follow",

          message: "You have a new follower.",

          link: `/users/${userId}`,
        });
      }
    } else {
      const [deletedFollow] = await tx
        .delete(follows)
        .where(
          and(
            eq(follows.followerId, userId),

            eq(
              follows.followingId,
              targetUserId,
            ),
          ),
        )
        .returning({
          followerId: follows.followerId,
        });

      changed = Boolean(deletedFollow);
    }

    // Queue synchronization only when the
    // relationship actually changes.

    if (changed) {
      await tx.insert(outboxJobs).values({
        kind: "stream.follow.sync",

        dedupeKey: `stream.follow.sync:${userId}:${targetUserId}:${randomUUID()}`,

        payload: {
          followerId: userId,

          followingId: targetUserId,
        },
      });
    }

    return {
      following,
    };
  });
}
