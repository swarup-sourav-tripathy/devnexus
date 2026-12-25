import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/connection";

import {
  profiles,
  profileTags,
  follows,
  questions,
  questionTags,
  posts,
  postTags,
  reposts,
} from "@/db/schema";

import { syncStreamUser } from "../integrations/stream/user";

import {
  setStreamUserFollow,
  syncStreamInterests,
} from "../integrations/stream/follow";

import {
  syncStreamActivity,
  deleteStreamActivity,
  syncStreamRepostActivity,
  streamActivityExists,
} from "../integrations/stream/activity";

import type { ContentType } from "@/types/content";

import type { OutboxJob } from "./outbox.processor";

const uuidSchema = z.string().uuid();

const streamJobSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("stream.profile.sync"),
    payload: z.object({
      userId: uuidSchema,
    }),
  }),

  z.object({
    kind: z.literal("stream.follow.sync"),
    payload: z.object({
      followerId: uuidSchema,
      followingId: uuidSchema,
    }),
  }),

  z.object({
    kind: z.literal("stream.question.sync"),
    payload: z.object({
      questionId: uuidSchema,
      authorId: uuidSchema,
    }),
  }),

  z.object({
    kind: z.literal("stream.post.sync"),
    payload: z.object({
      postId: uuidSchema,
      authorId: uuidSchema,
    }),
  }),

  z.object({
    kind: z.literal("stream.repost.sync"),
    payload: z.object({
      repostId: uuidSchema,
      userId: uuidSchema,
      targetType: z.enum(["question", "post"]),
      targetId: uuidSchema,
    }),
  }),
]);

export class InvalidStreamJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStreamJobError";
  }
}

async function findProfile(userId: string) {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  return profile ?? null;
}

async function syncProfileIdentity(userId: string) {
  const profile = await findProfile(userId);

  if (!profile) {
    return false;
  }

  await syncStreamUser({
    id: profile.id,
    name: profile.username,
    avatarUrl: profile.avatarUrl,
  });

  return true;
}

// Synchronize profile and currently selected interests.
async function handleProfileSync(userId: string) {
  const profileExists =
    await syncProfileIdentity(userId);

  if (!profileExists) {
    return;
  }

  const interests = await db
    .select({
      tagId: profileTags.tagId,
    })
    .from(profileTags)
    .where(eq(profileTags.userId, userId));

  await syncStreamInterests(
    userId,
    interests.map((interest) => interest.tagId),
  );
}

// Always derive follow state from PostgreSQL.
async function handleFollowSync(
  followerId: string,
  followingId: string,
) {
  const [follow] = await db
    .select()
    .from(follows)
    .where(
      and(
        eq(follows.followerId, followerId),
        eq(follows.followingId, followingId),
      ),
    )
    .limit(1);

  if (!follow) {
    await setStreamUserFollow(
      followerId,
      followingId,
      false,
    );

    return;
  }

  const [followerExists, followingExists] =
    await Promise.all([
      syncProfileIdentity(followerId),
      syncProfileIdentity(followingId),
    ]);

  await setStreamUserFollow(
    followerId,
    followingId,
    followerExists && followingExists,
  );
}

// Handles question creation, editing, deletion,
// votes, answers and related engagement events.
async function handleQuestionSync(
  questionId: string,
  authorId: string,
) {
  const [question] = await db
    .select()
    .from(questions)
    .where(eq(questions.id, questionId))
    .limit(1);

  if (!question) {
    await deleteStreamActivity(
      "question",
      questionId,
      authorId,
    );

    return;
  }

  const authorExists = await syncProfileIdentity(
    question.authorId,
  );

  if (!authorExists) {
    await deleteStreamActivity(
      "question",
      questionId,
      question.authorId,
    );

    return;
  }

  const tags = await db
    .select({
      tagId: questionTags.tagId,
    })
    .from(questionTags)
    .where(eq(questionTags.questionId, questionId));

  await syncStreamActivity({
    contentId: question.id,
    contentType: "doubt",
    authorId: question.authorId,
    title: question.title,
    tagIds: tags.map((tag) => tag.tagId),
    createdAt: question.createdAt,
  });
}

// Handles both discussion and suggestion posts.
async function handlePostSync(
  postId: string,
  authorId: string,
) {
  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post) {
    await deleteStreamActivity(
      "post",
      postId,
      authorId,
    );

    return;
  }

  const authorExists = await syncProfileIdentity(
    post.authorId,
  );

  if (!authorExists) {
    await deleteStreamActivity(
      "post",
      postId,
      post.authorId,
    );

    return;
  }

  const tags = await db
    .select({
      tagId: postTags.tagId,
    })
    .from(postTags)
    .where(eq(postTags.postId, postId));

  await syncStreamActivity({
    contentId: post.id,
    contentType: post.category,
    authorId: post.authorId,
    title: post.title,
    tagIds: tags.map((tag) => tag.tagId),
    createdAt: post.createdAt,
  });
}

async function handleRepostSync(payload: {
  repostId: string;
  userId: string;
  targetType: "question" | "post";
  targetId: string;
}) {
  const [repost] = await db
    .select()
    .from(reposts)
    .where(eq(reposts.id, payload.repostId))
    .limit(1);

  if (!repost) {
    await syncStreamRepostActivity({
      ...payload,
      active: false,
    });

    return;
  }

  const targetType = repost.questionId
    ? "question"
    : "post";

  const targetId = repost.questionId ?? repost.postId;

  if (
    !targetId ||
    repost.userId !== payload.userId ||
    targetType !== payload.targetType ||
    targetId !== payload.targetId
  ) {
    throw new InvalidStreamJobError(
      "Repost payload does not match database record",
    );
  }

  const identity = {
    repostId: repost.id,
    userId: repost.userId,
    targetType,
    targetId,
  } as const;

  const reposterExists = await syncProfileIdentity(
    repost.userId,
  );

  if (!reposterExists) {
    await syncStreamRepostActivity({
      ...identity,
      active: false,
    });

    return;
  }

  let contentType: ContentType;
  let authorId: string;

  if (targetType === "question") {
    const [question] = await db
      .select({
        id: questions.id,
        authorId: questions.authorId,
      })
      .from(questions)
      .where(eq(questions.id, targetId))
      .limit(1);

    if (!question) {
      await syncStreamRepostActivity({
        ...identity,
        active: false,
      });

      return;
    }

    contentType = "doubt";
    authorId = question.authorId;
  } else {
    const [post] = await db
      .select({
        id: posts.id,
        authorId: posts.authorId,
        category: posts.category,
      })
      .from(posts)
      .where(eq(posts.id, targetId))
      .limit(1);

    if (!post) {
      await syncStreamRepostActivity({
        ...identity,
        active: false,
      });

      return;
    }

    contentType = post.category;
    authorId = post.authorId;
  }

  const parentExists = await streamActivityExists(
    targetType,
    targetId,
  );

  if (!parentExists) {
    if (targetType === "question") {
      await handleQuestionSync(targetId, authorId);
    } else {
      await handlePostSync(targetId, authorId);
    }
  }

  await syncStreamRepostActivity({
    ...identity,
    active: true,
    contentType,
    createdAt: repost.createdAt,
  });
}

export async function processStreamJob(
  job: OutboxJob,
) {
  const parsed = streamJobSchema.safeParse({
    kind: job.kind,
    payload: job.payload,
  });

  if (!parsed.success) {
    throw new InvalidStreamJobError(
      parsed.error.issues[0]?.message ??
        "Invalid Stream job payload",
    );
  }

  const event = parsed.data;

  switch (event.kind) {
    case "stream.profile.sync":
      await handleProfileSync(event.payload.userId);
      break;

    case "stream.follow.sync":
      await handleFollowSync(
        event.payload.followerId,
        event.payload.followingId,
      );
      break;

    case "stream.question.sync":
      await handleQuestionSync(
        event.payload.questionId,
        event.payload.authorId,
      );
      break;

    case "stream.post.sync":
      await handlePostSync(
        event.payload.postId,
        event.payload.authorId,
      );
      break;

    case "stream.repost.sync":
      await handleRepostSync(event.payload);
      break;
  }
}
