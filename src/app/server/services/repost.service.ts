import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";

import {
  reposts,
  questions,
  posts,
  notifications,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";

import {
  enqueueRepostSync,
  type RepostTargetType,
} from "@/app/server/jobs/repost-sync";

import type { RepostResult } from "@/types/api";

export async function setRepost(
  userId: string,
  targetType: RepostTargetType,
  targetId: string,
  reposted: boolean,
): Promise<RepostResult> {
  return db.transaction(async (tx) => {
    const [target] =
      targetType === "question"
        ? await tx
            .select({
              id: questions.id,
              authorId: questions.authorId,
            })
            .from(questions)
            .where(eq(questions.id, targetId))
            .for("update")
        : await tx
            .select({
              id: posts.id,
              authorId: posts.authorId,
            })
            .from(posts)
            .where(eq(posts.id, targetId))
            .for("update");

    if (!target) {
      throw new ApiError(
        404,
        "Original content not found",
        "CONTENT_NOT_FOUND",
      );
    }

    const targetFilter =
      targetType === "question"
        ? eq(reposts.questionId, targetId)
        : eq(reposts.postId, targetId);

    const userRepostFilter = and(
      eq(reposts.userId, userId),
      targetFilter,
    );

    if (reposted) {
      const [created] = await tx
        .insert(reposts)
        .values({
          userId,
          questionId:
            targetType === "question"
              ? targetId
              : null,
          postId:
            targetType === "post"
              ? targetId
              : null,
        })
        .onConflictDoNothing()
        .returning({
          id: reposts.id,
        });

      if (created) {
        await enqueueRepostSync(tx, {
          repostId: created.id,
          userId,
          targetType,
          targetId,
        });

        if (target.authorId !== userId) {
          await tx.insert(notifications).values({
            userId: target.authorId,
            actorId: userId,
            kind: "repost",
            message:
              targetType === "question"
                ? "Reposted your doubt"
                : "Reposted your post",
            link:
              targetType === "question"
                ? `/questions/${targetId}`
                : `/posts/${targetId}`,
          });
        }
      }
    } else {
      const deleted = await tx
        .delete(reposts)
        .where(userRepostFilter)
        .returning({
          id: reposts.id,
        });

      for (const repost of deleted) {
        await enqueueRepostSync(tx, {
          repostId: repost.id,
          userId,
          targetType,
          targetId,
        });
      }
    }

    const [countResult] = await tx
      .select({
        repostCount: sql<number>`count(*)::int`,
      })
      .from(reposts)
      .where(targetFilter);

    const [viewerRepost] = await tx
      .select({
        id: reposts.id,
      })
      .from(reposts)
      .where(userRepostFilter)
      .limit(1);

    return {
      reposted: Boolean(viewerRepost),
      repostCount: countResult?.repostCount ?? 0,
    };
  });
}
