import "server-only";

import { eq, sql } from "drizzle-orm";

import { db } from "@/db";

import {
  contentViews,
  questions,
  posts,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";

import type {
  ContentTarget,
  ContentViewResult,
} from "@/types/api";

const VIEW_WINDOW_MINUTES = 30;
const MAX_VIEWS = 2147483647;

export async function recordContentView(
  target: ContentTarget,
  viewerId: string,
): Promise<ContentViewResult> {
  const { targetType, targetId } = target;

  return db.transaction(async (tx) => {
    // Lock the content row so concurrent view
    // requests cannot cause inconsistent counts.

    const [current] =
      targetType === "question"
        ? await tx
            .select({
              views: questions.views,
            })
            .from(questions)
            .where(eq(questions.id, targetId))
            .limit(1)
            .for("update")
        : await tx
            .select({
              views: posts.views,
            })
            .from(posts)
            .where(eq(posts.id, targetId))
            .limit(1)
            .for("update");

    if (!current) {
      throw new ApiError(
        404,
        "Content not found",
        "CONTENT_NOT_FOUND",
      );
    }

    // Prevent integer overflow.
    if (current.views >= MAX_VIEWS) {
      return current;
    }

    const [recorded] = await tx
      .insert(contentViews)
      .values({
        viewerId,

        questionId:
          targetType === "question"
            ? targetId
            : null,

        postId:
          targetType === "post"
            ? targetId
            : null,

        lastCountedAt: sql`now()`,
      })
      .onConflictDoUpdate({
        target:
          targetType === "question"
            ? [
                contentViews.questionId,
                contentViews.viewerId,
              ]
            : [
                contentViews.postId,
                contentViews.viewerId,
              ],

        set: {
          lastCountedAt: sql`now()`,
        },

        setWhere: sql`
          ${contentViews.lastCountedAt}
          <= now() - (
            ${VIEW_WINDOW_MINUTES}::int
            * interval '1 minute'
          )
        `,
      })
      .returning({
        id: contentViews.id,
      });

    // Already counted within the view window.
    if (!recorded) {
      return current;
    }

    const [updated] =
      targetType === "question"
        ? await tx
            .update(questions)
            .set({
              views: sql`${questions.views} + 1`,
            })
            .where(eq(questions.id, targetId))
            .returning({
              views: questions.views,
            })
        : await tx
            .update(posts)
            .set({
              views: sql`${posts.views} + 1`,
            })
            .where(eq(posts.id, targetId))
            .returning({
              views: posts.views,
            });

    if (!updated) {
      throw new ApiError(
        404,
        "Content not found",
        "CONTENT_NOT_FOUND",
      );
    }

    return updated;
  });
}
