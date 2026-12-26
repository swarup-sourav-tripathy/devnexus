import "server-only";

import { eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";

import {
  profiles,
  profileTags,
  follows,
  reposts,
} from "@/db/schema";

import type {
  FeedItem,
  FeedAuthor,
  FeedRepost,
  FeedScope,
  FeedContentType,
  Page,
} from "@/types/api";

import type {
  FeedQueryInput,
} from "@/validation/feed.validation";

import { ApiError } from "@/app/server/utils/api-error";
import { measure } from "@/app/server/utils/measure";

import {
  DEFAULT_PAGE_SIZE,
} from "@/app/server/utils/pagination";

import {
  encodeFeedCursor,
  decodeFeedCursor,
} from "@/app/server/utils/feed-cursor";

import {
  getStreamTimeline,
  type StreamTimelineInput,
} from "@/app/server/integrations/stream/timeline";

import { findQuestionsByIds } from "./question.service";
import { findPostsByIds } from "./post.service";

const MAX_PAGE_SCAN = 4;

const uuidSchema = z.string().uuid();

type StreamActivity = Awaited<
  ReturnType<typeof getStreamTimeline>
>["activities"][number];

type ActivityReference = {
  id: string;
  entity: "question" | "post" | "repost";
  entityId: string;
};

type RepostRow = typeof reposts.$inferSelect;

type ContentReference = {
  id: string;
  targetType: "question" | "post";
  targetId: string;
  repost: RepostRow | null;
};

// Ensure the authenticated user has an application profile.
async function ensureFeedProfile(userId: string) {
  const [profile] = await db
    .select({
      id: profiles.id,
    })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (!profile) {
    throw new ApiError(
      404,
      "Your profile was not found",
      "PROFILE_NOT_FOUND",
    );
  }
}

// Users without interests or follows receive
// the community discovery feed.
async function resolveFeedScope(
  userId: string,
  requestedScope: FeedScope,
): Promise<FeedScope> {
  if (requestedScope === "discover") {
    return "discover";
  }

  const [following, interests] =
    await Promise.all([
      db
        .select({
          id: follows.followingId,
        })
        .from(follows)
        .where(eq(follows.followerId, userId))
        .limit(1),

      db
        .select({
          id: profileTags.tagId,
        })
        .from(profileTags)
        .where(eq(profileTags.userId, userId))
        .limit(1),
    ]);

  return following.length || interests.length
    ? "personalized"
    : "discover";
}

// Convert the deterministic Stream activity ID
// into an authoritative database reference.
function parseActivityReference(
  activity: StreamActivity,
): ActivityReference | null {
  const match = /^(question|post|repost)_(.+)$/.exec(
    activity.id,
  );

  if (!match) {
    return null;
  }

  const parsed = uuidSchema.safeParse(match[2]);

  if (!parsed.success) {
    return null;
  }

  return {
    id: activity.id,

    entity: match[1] as ActivityReference["entity"],
    entityId: parsed.data,
  };
}

async function hydrateFeed(
  activities: StreamActivity[],
  viewerId: string,
  contentType: FeedContentType,
): Promise<FeedItem[]> {
  const activityReferences: ActivityReference[] = [];

  const seen = new Set<string>();

  for (const activity of activities) {
    const reference =
      parseActivityReference(activity);

    if (!reference || seen.has(reference.id)) {
      continue;
    }

    seen.add(reference.id);

    activityReferences.push(reference);
  }

  const repostIds = [
    ...new Set(
      activityReferences
        .filter((reference) => reference.entity === "repost")
        .map((reference) => reference.entityId),
    ),
  ];

  const repostRows = repostIds.length
    ? await db
        .select()
        .from(reposts)
        .where(inArray(reposts.id, repostIds))
    : [];

  const repostMap = new Map(
    repostRows.map((repost) => [repost.id, repost]),
  );

  const references: ContentReference[] = [];

  for (const reference of activityReferences) {
    if (reference.entity !== "repost") {
      references.push({
        id: reference.id,
        targetType: reference.entity,
        targetId: reference.entityId,
        repost: null,
      });

      continue;
    }

    const repost = repostMap.get(reference.entityId);

    if (!repost) {
      continue;
    }

    const targetId = repost.questionId ?? repost.postId;

    if (!targetId) {
      continue;
    }

    references.push({
      id: reference.id,
      targetType: repost.questionId ? "question" : "post",
      targetId,
      repost,
    });
  }

  const questionIds = references
    .filter((reference) => reference.targetType === "question")
    .map((reference) => reference.targetId);

  const postIds = references
    .filter((reference) => reference.targetType === "post")
    .map((reference) => reference.targetId);

  // Fetch current content and engagement in batches.
  const [questionRows, postRows] =
    await Promise.all([
      findQuestionsByIds(
        questionIds,
        viewerId,
      ),

      findPostsByIds(
        postIds,
        viewerId,
      ),
    ]);

  const questionMap = new Map(
    questionRows.map((question) => [
      question.id,
      question,
    ]),
  );

  const postMap = new Map(
    postRows.map((post) => [
      post.id,
      post,
    ]),
  );

  const authorIds = [
    ...new Set([
      ...questionRows.map(
        (question) => question.authorId,
      ),

      ...postRows.map(
        (post) => post.authorId,
      ),

      ...repostRows.map(
        (repost) => repost.userId,
      ),
    ]),
  ];

  const authors: FeedAuthor[] =
    authorIds.length
      ? await db
          .select({
            id: profiles.id,
            username: profiles.username,
            displayName: profiles.displayName,
            avatarUrl: profiles.avatarUrl,
          })
          .from(profiles)
          .where(
            inArray(profiles.id, authorIds),
          )
      : [];

  const authorMap = new Map(
    authors.map((author) => [
      author.id,
      author,
    ]),
  );

  const items: FeedItem[] = [];

  // Preserve the ordering provided by Stream.
  for (const reference of references) {
    let repostInfo: FeedRepost | null = null;

    if (reference.repost) {
      const reposter = authorMap.get(
        reference.repost.userId,
      );

      if (!reposter) {
        continue;
      }

      repostInfo = {
        id: reference.repost.id,
        user: reposter,
        createdAt: reference.repost.createdAt.toISOString(),
      };
    }

    if (reference.targetType === "question") {
      const question = questionMap.get(
        reference.targetId,
      );

      // PostgreSQL is authoritative.
      // Ignore stale Stream activities.
      if (!question) {
        continue;
      }

      if (
        contentType !== "all" &&
        contentType !== "doubt"
      ) {
        continue;
      }

      const author = authorMap.get(
        question.authorId,
      );

      if (!author) {
        continue;
      }

      items.push({
        id: reference.id,
        targetType: "question",
        targetId: question.id,
        contentType: "doubt",
        createdAt: repostInfo?.createdAt ?? question.createdAt,
        author,
        repost: repostInfo,
        data: question,
      });

      continue;
    }

    const post = postMap.get(
      reference.targetId,
    );

    if (!post) {
      continue;
    }

    // A discussion may have been changed into
    // a suggestion before Stream is synchronized.
    if (
      contentType !== "all" &&
      post.category !== contentType
    ) {
      continue;
    }

    const author = authorMap.get(
      post.authorId,
    );

    if (!author) {
      continue;
    }

    items.push({
      id: reference.id,
      targetType: "post",
      targetId: post.id,
      contentType: post.category,
      createdAt: repostInfo?.createdAt ?? post.createdAt,
      author,
      repost: repostInfo,
      data: post,
    });
  }

  return items;
}

async function readStreamPage(
  input: StreamTimelineInput,
) {
  try {
    return await getStreamTimeline(input);
  } catch {
    throw new ApiError(
      503,
      "Feed is temporarily unavailable",
      "FEED_UNAVAILABLE",
    );
  }
}

export async function listFeed(
  userId: string,
  filters: FeedQueryInput,
): Promise<Page<FeedItem>> {
  await measure(
    "Feed: Profile lookup",
    () => ensureFeedProfile(userId),
  );

  const limit =
    filters.limit ?? DEFAULT_PAGE_SIZE;

  const contentType =
    filters.contentType ?? "all";

  const requestedScope =
    filters.scope ?? "personalized";

  const savedCursor = filters.cursor
    ? decodeFeedCursor(filters.cursor)
    : null;

  if (
    savedCursor &&
    (
      savedCursor.userId !== userId ||
      savedCursor.contentType !== contentType ||
      savedCursor.requestedScope !== requestedScope ||
      savedCursor.limit !== limit
    )
  ) {
    throw new ApiError(
      400,
      "Cursor does not match the current feed filters",
      "INVALID_CURSOR",
    );
  }

  // Retain the original resolved scope across pages.
  const resolvedScope =
    savedCursor?.resolvedScope ??
    await measure(
      "Feed: Scope resolution",
      () => resolveFeedScope(
        userId,
        requestedScope,
      ),
    );

  let providerCursor =
    savedCursor?.providerCursor;

  let items: FeedItem[] = [];

  let nextProviderCursor: string | null = null;

  // Skip empty pages caused by deleted or stale
  // activities, with a bounded number of attempts.
  for (
    let attempt = 0;
    attempt < MAX_PAGE_SCAN;
    attempt++
  ) {
    const page = await measure(
      `Feed: Stream page ${attempt + 1}`,
      () => readStreamPage({
        userId,
        contentType,
        scope: resolvedScope,
        limit,
        cursor: providerCursor,
      }),
    );

    items = await measure(
      `Feed: Hydration ${attempt + 1}`,
      () => hydrateFeed(
        page.activities,
        userId,
        contentType,
      ),
    );

    nextProviderCursor =
      page.nextCursor || null;

    if (
      nextProviderCursor &&
      nextProviderCursor === providerCursor
    ) {
      throw new ApiError(
        503,
        "Feed pagination is temporarily unavailable",
        "FEED_CURSOR_ERROR",
      );
    }

    if (
      items.length > 0 ||
      !nextProviderCursor
    ) {
      break;
    }

    providerCursor = nextProviderCursor;
  }

  return {
    items,

    nextCursor: nextProviderCursor
      ? encodeFeedCursor({
          version: 1,
          userId,
          contentType,
          requestedScope,
          resolvedScope,
          limit,
          providerCursor: nextProviderCursor,
        })
      : null,
  };
}
