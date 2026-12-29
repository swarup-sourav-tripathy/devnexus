import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  bookmarks,
  questions,
  posts,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import {
  bookmarkCursorSchema,
  type BookmarkCursorInput,
  type BookmarkFiltersInput,
  type SetBookmarkInput,
} from "@/validation/bookmark.validation";

import type {
  Bookmark,
  BookmarkResult,
  ContentTarget,
  Page,
} from "@/types/api";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

function bookmarkSelection() {
  return {
    id: bookmarks.id,
    targetType: sql<Bookmark["targetType"]>`
      CASE
        WHEN ${bookmarks.questionId} IS NOT NULL THEN 'question'
        ELSE 'post'
      END
    `,
    targetId: sql<string>`
      COALESCE(
        ${bookmarks.questionId},
        ${bookmarks.postId}
      )
    `,
    contentType: sql<Bookmark["contentType"]>`
      CASE
        WHEN ${bookmarks.questionId} IS NOT NULL THEN 'doubt'
        ELSE ${posts.category}::text
      END
    `,
    title: sql<string>`
      COALESCE(
        ${questions.title},
        ${posts.title}
      )
    `,
    authorId: sql<string>`
      COALESCE(
        ${questions.authorId},
        ${posts.authorId}
      )
    `,
    author: {
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    },
    excerpt: sql<string>`
      LEFT(
        COALESCE(
          ${questions.description},
          ${posts.content},
          ''
        ),
        240
      )
    `,
    createdAt: sql<string>`
      to_char(
        ${bookmarks.createdAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
  };
}

function bookmarkTargetCondition(target: ContentTarget): SQL {
  if (target.targetType === "question") {
    return eq(bookmarks.questionId, target.targetId);
  }
  return eq(bookmarks.postId, target.targetId);
}

function bookmarkTargetColumns(target: ContentTarget) {
  return {
    questionId: target.targetType === "question" ? target.targetId : null,
    postId: target.targetType === "post" ? target.targetId : null,
  };
}

function decodeBookmarkCursor(value: string): BookmarkCursorInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));
  } catch {
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }
  return validate(bookmarkCursorSchema, parsed);
}

function encodeBookmarkCursor(
  bookmark: Bookmark,
  filters: BookmarkFiltersInput,
): string {
  const cursor: BookmarkCursorInput = {
    id: bookmark.id,
    createdAt: bookmark.createdAt,
    contentType: filters.contentType ?? "all",
    q: filters.q,
    sort: filters.sort ?? "newest",
  };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function listBookmarks(
  userId: string,
  filters: BookmarkFiltersInput,
): Promise<Page<Bookmark>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const contentType = filters.contentType ?? "all";
  const sort = filters.sort ?? "newest";
  const q = filters.q;
  const conditions: SQL[] = [eq(bookmarks.userId, userId)];

  if (contentType === "doubt") {
    conditions.push(isNotNull(bookmarks.questionId));
  }
  if (contentType === "discussion" || contentType === "suggestion") {
    conditions.push(
      isNotNull(bookmarks.postId),
      eq(posts.category, contentType),
    );
  }
  if (q) {
    conditions.push(
      sql`
        (
          strpos(
            lower(
              COALESCE(
                ${questions.title},
                ${posts.title},
                ''
              )
            ),
            lower(${q})
          ) > 0

          OR

          strpos(
            lower(
              COALESCE(
                ${questions.description},
                ${posts.content},
                ''
              )
            ),
            lower(${q})
          ) > 0
        )
      `,
    );
  }
  if (filters.cursor) {
    const cursor = decodeBookmarkCursor(filters.cursor);
    if (
      cursor.contentType !== contentType ||
      cursor.sort !== sort ||
      cursor.q !== q
    ) {
      throw new ApiError(
        400,
        "Cursor does not match the current filters",
        "INVALID_CURSOR",
      );
    }
    conditions.push(
      sort === "oldest"
        ? sql`
            (${bookmarks.createdAt}, ${bookmarks.id}) >
            (
              ${cursor.createdAt}::timestamptz,
              ${cursor.id}::uuid
            )
          `
        : sql`
            (${bookmarks.createdAt}, ${bookmarks.id}) <
            (
              ${cursor.createdAt}::timestamptz,
              ${cursor.id}::uuid
            )
          `,
    );
  }

  const rows = await db
    .select(bookmarkSelection())
    .from(bookmarks)
    .leftJoin(questions, eq(bookmarks.questionId, questions.id))
    .leftJoin(posts, eq(bookmarks.postId, posts.id))
    .innerJoin(
      profiles,
      eq(
        profiles.id,
        sql<string>`
          COALESCE(
            ${questions.authorId},
            ${posts.authorId}
          )
        `,
      ),
    )
    .where(and(...conditions))
    .orderBy(
      sort === "oldest"
        ? asc(bookmarks.createdAt)
        : desc(bookmarks.createdAt),

      sort === "oldest"
        ? asc(bookmarks.id)
        : desc(bookmarks.id),
    )
    .limit(limit + 1);

  return paginate(rows, limit, (bookmark) => encodeBookmarkCursor(bookmark, filters));
}

async function ensureBookmarkActor(tx: Transaction, userId: string) {
  const [profile] = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1)
    .for("no key update");
  if (!profile) {
    throw new ApiError(404, "Your profile was not found", "PROFILE_NOT_FOUND");
  }
}

async function ensureBookmarkTarget(
  tx: Transaction,
  target: ContentTarget,
) {
  if (target.targetType === "question") {
    const [question] = await tx
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.id, target.targetId))
      .limit(1)
      .for("key share");
    if (!question) {
      throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
    }
    return;
  }
  const [post] = await tx
    .select({ id: posts.id })
    .from(posts)
    .where(eq(posts.id, target.targetId))
    .limit(1)
    .for("key share");
  if (!post) {
    throw new ApiError(404, "Post not found", "POST_NOT_FOUND");
  }
}

export async function setBookmarkStatus(
  userId: string,
  input: SetBookmarkInput,
): Promise<BookmarkResult> {
  return db.transaction(async (tx) => {
    await ensureBookmarkActor(tx, userId);
    const condition = and(
      eq(bookmarks.userId, userId),
      bookmarkTargetCondition(input),
    );
    if (input.bookmarked) {
      await ensureBookmarkTarget(tx, input);
      await tx.insert(bookmarks).values({
        userId,
        ...bookmarkTargetColumns(input),
      }).onConflictDoNothing();
      const [bookmark] = await tx
        .select({ id: bookmarks.id })
        .from(bookmarks)
        .where(condition)
        .limit(1);
      if (!bookmark) {
        throw new ApiError(500, "Failed to save bookmark", "BOOKMARK_CREATE_FAILED");
      }
      return { bookmarked: true };
    }
    await tx.delete(bookmarks).where(condition);
    return { bookmarked: false };
  });
}
