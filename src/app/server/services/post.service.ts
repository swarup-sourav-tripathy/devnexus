import "server-only";

import { randomUUID } from "node:crypto";

import {
  and,
  desc,
  eq,
  inArray,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  posts,
  postTags,
  postImages,
  postLikes,
  publicMedia,
  reposts,
  tags,
  comments,
  bookmarks,
  notifications,
  outboxJobs,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
import { buildHashtagPreview } from "@/lib/hashtags";
import { validate } from "@/app/server/utils/validation";
import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";
import {
  resolveContentWrite,
} from "@/app/server/utils/rich-text";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import {
  postCursorSchema,
  type PostCursorInput,
  type PostFiltersInput,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/validation/post.validation";

import type {
  Post,
  Page,
} from "@/types/api";
import {
  enqueueRepostCleanupForTarget,
  enqueueRepostRefreshForTarget,
} from "@/app/server/jobs/repost-sync";
import { syncContentTags } from
  "@/app/server/utils/content-tags";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type QueryReader = Pick<typeof db, "select">;

const postLikeCount = sql<number>`
  (
    SELECT COUNT(*)::int
    FROM ${postLikes}
    WHERE ${postLikes.postId} = ${posts.id}
  )
`;

function postSelection(viewerId: string) {
  return {
    id: posts.id,
    category: posts.category,
    contentType: posts.category,
    authorId: posts.authorId,
    title: posts.title,
    content: posts.content,
    views: posts.views,
    createdAt: sql<string>`
      to_char(
        ${posts.createdAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    updatedAt: sql<string>`
      to_char(
        ${posts.updatedAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    tags: sql<string[]>`
      ARRAY(
        SELECT t.name
        FROM ${postTags} AS pt
        INNER JOIN ${tags} AS t
          ON pt.tag_id = t.id
        WHERE pt.post_id = "posts"."id"
        ORDER BY t.name
      )
    `,
    manualTags: sql<string[]>`
      ARRAY(
        SELECT t.name
        FROM ${postTags} AS pt
        INNER JOIN ${tags} AS t
          ON pt.tag_id = t.id
        WHERE pt.post_id = "posts"."id"
          AND pt.manual = true
        ORDER BY t.name
      )
    `,
    imageIds: sql<string[]>`
      ARRAY(
        SELECT ${postImages.mediaId}
        FROM ${postImages}
        WHERE ${postImages.postId} = ${posts.id}
        ORDER BY ${postImages.position}
      )
    `,
    imageUrls: sql<string[]>`
      ARRAY(
        SELECT ${publicMedia.url}
        FROM ${postImages}
        INNER JOIN ${publicMedia}
          ON ${postImages.mediaId} = ${publicMedia.id}
        WHERE ${postImages.postId} = ${posts.id}
        ORDER BY ${postImages.position}
      )
    `,
    likeCount: postLikeCount,
    commentCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${comments} AS c
        WHERE c.post_id = "posts"."id"
      )
    `,
    liked: sql<boolean>`
      EXISTS (
        SELECT 1
        FROM ${postLikes}
        WHERE ${postLikes.postId} = ${posts.id}
        AND ${postLikes.userId} = ${viewerId}
      )
    `,
    bookmarked: sql<boolean>`
      EXISTS (
        SELECT 1
        FROM ${bookmarks} AS b
        WHERE b.post_id = "posts"."id"
          AND b.user_id = ${viewerId}
      )
    `,
    repostCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${reposts} AS r
        WHERE r.post_id = "posts"."id"
      )
    `,
    reposted: sql<boolean>`
      EXISTS (
        SELECT 1
        FROM ${reposts} AS r
        WHERE r.post_id = "posts"."id"
          AND r.user_id = ${viewerId}
      )
    `,
  };
}

function withPostPreview(post: Post): Post {
  const {
    contentDocument,
    ...data
  } = post;

  return {
    ...data,
    hashtagPreview: buildHashtagPreview(
      contentDocument,
      data.content,
    ),
  };
}

async function readPost(
  connection: QueryReader,
  postId: string,
  viewerId: string,
): Promise<Post> {
  const [post] = await connection
    .select({
      ...postSelection(viewerId),

      contentDocument: posts.contentDocument,
    })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post) {
    throw new ApiError(404, "Post not found", "POST_NOT_FOUND");
  }

  return post;
}

export async function findPostById(
  postId: string,
  viewerId: string,
): Promise<Post> {
  return readPost(db, postId, viewerId);
}

export async function findPostsByIds(
  ids: string[],
  viewerId: string,
): Promise<Post[]> {
  if (!ids.length) {
    return [];
  }

  const rows = await db
    .select({
      ...postSelection(viewerId),
      contentDocument: posts.contentDocument,
    })
    .from(posts)
    .where(inArray(posts.id, [...new Set(ids)]));

  return rows.map(withPostPreview);
}

function decodePostCursor(value: string): PostCursorInput {
  let parsed: unknown;

  try {
    parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf-8"),
    );
  } catch {
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }

  return validate(postCursorSchema, parsed);
}

function encodePostCursor(
  post: Post,
  filters: PostFiltersInput,
): string {
  const cursor: PostCursorInput = {
    id: post.id,
    createdAt: post.createdAt,
    likeCount: post.likeCount,
    sort: filters.sort ?? "newest",
    authorId: filters.authorId,
    tag: filters.tag,
    category: filters.category,
  };

  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function listPosts(
  viewerId: string,
  filters: PostFiltersInput,
): Promise<Page<Post>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const sort = filters.sort ?? "newest";
  const conditions: SQL[] = [];

  if (filters.authorId) {
    conditions.push(eq(posts.authorId, filters.authorId));
  }
  if (filters.category) {
    conditions.push(eq(posts.category, filters.category));
  }
  if (filters.tag) {
    conditions.push(sql`
      EXISTS (
        SELECT 1
        FROM ${postTags}
        INNER JOIN ${tags} ON ${postTags.tagId} = ${tags.id}
        WHERE ${postTags.postId} = ${posts.id}
        AND ${tags.name} = ${filters.tag}
      )
    `);
  }

  if (filters.cursor) {
    const cursor = decodePostCursor(filters.cursor);
    if (
      cursor.sort !== sort ||
      cursor.authorId !== filters.authorId ||
      cursor.tag !== filters.tag ||
      cursor.category !== filters.category
    ) {
      throw new ApiError(400, "Cursor does not match the current filters", "INVALID_CURSOR");
    }
    if (sort === "popular") {
      conditions.push(sql`
        (${postLikeCount}, ${posts.createdAt}, ${posts.id}) <
        (${cursor.likeCount}::int, ${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)
      `);
    } else {
      conditions.push(sql`
        (${posts.createdAt}, ${posts.id}) <
        (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)
      `);
    }
  }

  const ordering = sort === "popular"
    ? [desc(postLikeCount), desc(posts.createdAt), desc(posts.id)]
    : [desc(posts.createdAt), desc(posts.id)];
  const rows = await db
    .select({
      ...postSelection(viewerId),
      contentDocument: posts.contentDocument,
    })
    .from(posts)
    .where(and(...conditions))
    .orderBy(...ordering)
    .limit(limit + 1);

  return paginate(
    rows.map(withPostPreview),
    limit,
    (post) => encodePostCursor(post, filters),
  );
}

async function ensurePostActor(tx: Transaction, userId: string) {
  const [profile] = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1)
    .for("key share");

  if (!profile) {
    throw new ApiError(404, "Your profile was not found", "PROFILE_NOT_FOUND");
  }
}

async function lockPost(tx: Transaction, postId: string) {
  const [post] = await tx
    .select({ id: posts.id, authorId: posts.authorId })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1)
    .for("no key update");

  if (!post) {
    throw new ApiError(404, "Post not found", "POST_NOT_FOUND");
  }

  return post;
}

function ensurePostOwner(authorId: string, userId: string) {
  if (authorId !== userId) {
    throw new ApiError(403, "You are not authorized to modify this post", "POST_FORBIDDEN");
  }
}

async function queuePostSync(
  tx: Transaction,
  postId: string,
  authorId: string,
) {
  await tx.insert(outboxJobs).values({
    kind: "stream.post.sync",
    dedupeKey: `stream.post.sync:${postId}:${randomUUID()}`,
    payload: { postId, authorId },
  });
}

function ensureAttachmentsDeferred(imageIds?: string[]) {
  if (imageIds?.length) {
    throw new ApiError(400, "Image attachments are currently unavailable", "IMAGE_UPLOAD_DEFERRED");
  }
}

export async function createPost(
  userId: string,
  input: CreatePostInput,
): Promise<Post> {
  ensureAttachmentsDeferred(input.imageIds);
  const body = resolveContentWrite(
    input.content,
    input.contentDocument,
    VALIDATION_LIMITS.postContent,
  );
  return db.transaction(async (tx) => {
    await ensurePostActor(tx, userId);
    const [post] = await tx.insert(posts).values({
      authorId: userId,
      category: input.category,
      title: input.title,
      content: body.text,
      contentDocument: body.document,
    }).returning({ id: posts.id });
    if (!post) {
      throw new ApiError(500, "Failed to create post", "POST_CREATE_FAILED");
    }
    await syncContentTags(
      tx,
      "post",
      post.id,
      input.tags,
    );
    await queuePostSync(tx, post.id, userId);
    return readPost(tx, post.id, userId);
  });
}

export async function updatePost(
  postId: string,
  userId: string,
  input: UpdatePostInput,
): Promise<Post> {
  ensureAttachmentsDeferred(input.imageIds);
  const body = resolveContentWrite(
    input.content,
    input.contentDocument,
    VALIDATION_LIMITS.postContent,
  );
  return db.transaction(async (tx) => {
    const post = await lockPost(tx, postId);
    ensurePostOwner(post.authorId, userId);
    const patch: Partial<
      typeof posts.$inferInsert
    > = {
      updatedAt: new Date(),
    };

    if (input.category !== undefined) {
      patch.category = input.category;
    }

    if (input.title !== undefined) {
      patch.title = input.title;
    }

    if (body !== undefined) {
      patch.content = body.text;
      patch.contentDocument = body.document;
    }

    await tx
      .update(posts)
      .set(patch)
      .where(eq(posts.id, postId));
    if (
      input.tags !== undefined ||
      body !== undefined
    ) {
      await syncContentTags(
        tx,
        "post",
        postId,
        input.tags,
      );
    }
    if (input.imageIds !== undefined) {
      await tx.delete(postImages).where(eq(postImages.postId, postId));
    }
    await queuePostSync(tx, postId, post.authorId);
    if (input.category !== undefined) {
      await enqueueRepostRefreshForTarget(
        tx,
        "post",
        postId,
      );
    }
    return readPost(tx, postId, userId);
  });
}

export async function deletePost(
  postId: string,
  userId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const post = await lockPost(tx, postId);
    ensurePostOwner(post.authorId, userId);
    await enqueueRepostCleanupForTarget(
      tx,
      "post",
      postId,
    );
    await tx.delete(posts).where(eq(posts.id, postId));
    await queuePostSync(tx, postId, post.authorId);
  });
}

export async function setPostLikeStatus(
  postId: string,
  userId: string,
  liked: boolean,
): Promise<Post> {
  return db.transaction(async (tx) => {
    await ensurePostActor(tx, userId);
    const post = await lockPost(tx, postId);
    if (liked && post.authorId === userId) {
      throw new ApiError(400, "You cannot like your own post", "SELF_LIKE_NOT_ALLOWED");
    }
    let changed = false;
    if (liked) {
      const [createdLike] = await tx.insert(postLikes).values({ postId, userId })
        .onConflictDoNothing({ target: [postLikes.postId, postLikes.userId] })
        .returning({ userId: postLikes.userId });
      if (createdLike) {
        changed = true;
        await tx.insert(notifications).values({
          userId: post.authorId,
          actorId: userId,
          kind: "post_like",
          message: "Someone liked your post.",
          link: `/posts/${postId}`,
        });
      }
    } else {
      const [deletedLike] = await tx.delete(postLikes).where(and(
        eq(postLikes.postId, postId),
        eq(postLikes.userId, userId),
      )).returning({ userId: postLikes.userId });
      changed = Boolean(deletedLike);
    }
    if (changed) {
      await queuePostSync(tx, postId, post.authorId);
    }
    return readPost(tx, postId, userId);
  });
}
