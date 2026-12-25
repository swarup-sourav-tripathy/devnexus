import "server-only";

import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import type { Database } from "@/db";

import {
  outboxJobs,
  reposts,
  questions,
  posts,
} from "@/db/schema";

type Transaction =
  Parameters<Parameters<Database["transaction"]>[0]>[0];

export type RepostTargetType = "question" | "post";

export interface RepostSyncPayload {
  repostId: string;
  userId: string;
  targetType: RepostTargetType;
  targetId: string;
}

export async function enqueueRepostSync(
  tx: Transaction,
  payload: RepostSyncPayload,
) {
  await tx.insert(outboxJobs).values({
    kind: "stream.repost.sync",
    dedupeKey:
      `stream.repost.sync:${payload.repostId}:${randomUUID()}`,
    payload: { ...payload },
  });
}

export async function enqueueRepostCleanupForTarget(
  tx: Transaction,
  targetType: RepostTargetType,
  targetId: string,
) {
  if (targetType === "question") {
    await tx
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.id, targetId))
      .for("update");
  } else {
    await tx
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.id, targetId))
      .for("update");
  }

  const existingReposts = await tx
    .select({
      id: reposts.id,
      userId: reposts.userId,
    })
    .from(reposts)
    .where(
      targetType === "question"
        ? eq(reposts.questionId, targetId)
        : eq(reposts.postId, targetId),
    );

  for (let i = 0; i < existingReposts.length; i += 100) {
    const batch = existingReposts.slice(i, i + 100);

    await tx.insert(outboxJobs).values(
      batch.map((repost) => ({
        kind: "stream.repost.sync",
        dedupeKey:
          `stream.repost.sync:${repost.id}:${randomUUID()}`,
        payload: {
          repostId: repost.id,
          userId: repost.userId,
          targetType,
          targetId,
        },
      })),
    );
  }
}

export async function enqueueRepostRefreshForTarget(
  tx: Transaction,
  targetType: RepostTargetType,
  targetId: string,
) {
  await enqueueRepostCleanupForTarget(
    tx,
    targetType,
    targetId,
  );
}
