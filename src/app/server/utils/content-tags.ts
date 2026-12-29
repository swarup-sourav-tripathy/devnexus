import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db";

import {
  questions,
  questionTags,
  posts,
  postTags,
  tags,
} from "@/db/schema";

import { ApiError } from "./api-error";

import {
  mergeContentTags,
} from "@/lib/hashtags";

import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type TargetType = "question" | "post";

async function readManualTags(
  tx: Transaction,
  targetType: TargetType,
  targetId: string,
): Promise<string[]> {
  const rows =
    targetType === "question"
      ? await tx
          .select({
            name: tags.name,
          })
          .from(questionTags)
          .innerJoin(
            tags,
            eq(questionTags.tagId, tags.id),
          )
          .where(
            and(
              eq(questionTags.questionId, targetId),
              eq(questionTags.manual, true),
            ),
          )
      : await tx
          .select({
            name: tags.name,
          })
          .from(postTags)
          .innerJoin(
            tags,
            eq(postTags.tagId, tags.id),
          )
          .where(
            and(
              eq(postTags.postId, targetId),
              eq(postTags.manual, true),
            ),
          );

  return rows.map((row) => row.name);
}

export async function syncContentTags(
  tx: Transaction,
  targetType: TargetType,
  targetId: string,
  inputTags?: string[],
) {
  const [content] =
    targetType === "question"
      ? await tx
          .select({
            document: questions.descriptionDocument,
          })
          .from(questions)
          .where(eq(questions.id, targetId))
          .limit(1)
      : await tx
          .select({
            document: posts.contentDocument,
          })
          .from(posts)
          .where(eq(posts.id, targetId))
          .limit(1);

  if (!content) {
    throw new ApiError(
      404,
      "Content not found",
      "CONTENT_NOT_FOUND",
    );
  }

  const manualTags =
    inputTags ??
    (await readManualTags(
      tx,
      targetType,
      targetId,
    ));

  const manualTagSet = new Set(manualTags);

  const names = mergeContentTags(
    manualTags,
    content.document,
  ).sort();

  if (
    names.length >
    VALIDATION_LIMITS.questionTags
  ) {
    throw new ApiError(
      400,
      `Use at most ${VALIDATION_LIMITS.questionTags} tags, including hashtags in the description.`,
      "TAG_LIMIT_EXCEEDED",
    );
  }

  if (
    targetType === "question" &&
    names.length === 0
  ) {
    throw new ApiError(
      400,
      "A doubt requires at least one tag or hashtag.",
      "TAG_REQUIRED",
    );
  }

  if (names.length > 0) {
    await tx
      .insert(tags)
      .values(
        names.map((name) => ({ name })),
      )
      .onConflictDoNothing({
        target: tags.name,
      });
  }

  const resolved = names.length
    ? await tx
        .select({
          id: tags.id,
          name: tags.name,
        })
        .from(tags)
        .where(inArray(tags.name, names))
    : [];

  if (resolved.length !== names.length) {
    throw new ApiError(
      500,
      "Failed to resolve content tags",
      "CONTENT_TAGS_ERROR",
    );
  }

  if (targetType === "question") {
    await tx
      .delete(questionTags)
      .where(
        eq(questionTags.questionId, targetId),
      );

    if (resolved.length) {
      await tx.insert(questionTags).values(
        resolved.map((tag) => ({
          questionId: targetId,
          tagId: tag.id,
          manual: manualTagSet.has(tag.name),
        })),
      );
    }
  } else {
    await tx
      .delete(postTags)
      .where(
        eq(postTags.postId, targetId),
      );

    if (resolved.length) {
      await tx.insert(postTags).values(
        resolved.map((tag) => ({
          postId: targetId,
          tagId: tag.id,
          manual: manualTagSet.has(tag.name),
        })),
      );
    }
  }
}
