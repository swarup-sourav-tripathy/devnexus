import "server-only";

import { randomUUID } from "node:crypto";

import {
  and,
  asc,
  desc,
  eq,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  questions,
  answers,
  posts,
  comments,
  notifications,
  outboxJobs,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import {
  commentCursorSchema,
  type CommentCursorInput,
  type CommentFiltersInput,
  type CreateCommentInput,
  type UpdateCommentInput,
} from "@/validation/comment.validation";

import type {
  Comment,
  Page,
} from "@/types/api";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type QueryReader = Pick<typeof db, "select">;

type Target = {
  targetType: Comment["targetType"];
  targetId: string;
};

type TargetContext = {
  ownerId: string;
  syncKind:
    | "stream.question.sync"
    | "stream.post.sync";
  syncId: string;
  syncAuthorId: string;
};

const commentTargetSelection = {
  targetType: sql<Comment["targetType"]>`
    CASE
      WHEN ${comments.questionId} IS NOT NULL THEN 'question'
      WHEN ${comments.answerId} IS NOT NULL THEN 'answer'
      ELSE 'post'
    END
  `,
  targetId: sql<string>`
    COALESCE(
      ${comments.questionId},
      ${comments.answerId},
      ${comments.postId}
    )
  `,
};

function commentSelection() {
  return {
    id: comments.id,
    authorId: comments.authorId,
    ...commentTargetSelection,
    parentCommentId: comments.parentCommentId,
    content: comments.content,
    replyCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${comments} AS child
        WHERE child.parent_comment_id = ${comments.id}
      )
    `,
    createdAt: sql<string>`
      to_char(
        ${comments.createdAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    updatedAt: sql<string>`
      to_char(
        ${comments.updatedAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
  };
}

function targetCondition(target: Target): SQL {
  switch (target.targetType) {
    case "question":
      return eq(comments.questionId, target.targetId);
    case "answer":
      return eq(comments.answerId, target.targetId);
    case "post":
      return eq(comments.postId, target.targetId);
  }
}

function targetColumns(target: Target) {
  return {
    questionId: target.targetType === "question" ? target.targetId : null,
    answerId: target.targetType === "answer" ? target.targetId : null,
    postId: target.targetType === "post" ? target.targetId : null,
  };
}

async function readComment(
  connection: QueryReader,
  commentId: string,
): Promise<Comment> {
  const [comment] = await connection
    .select(commentSelection())
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  if (!comment) {
    throw new ApiError(404, "Comment not found", "COMMENT_NOT_FOUND");
  }
  return comment;
}

async function readQuestionTarget(
  connection: QueryReader,
  questionId: string,
  lock: boolean,
): Promise<TargetContext> {
  const query = connection
    .select({ id: questions.id, authorId: questions.authorId })
    .from(questions)
    .where(eq(questions.id, questionId))
    .limit(1);
  const [question] = await (lock ? query.for("no key update") : query);
  if (!question) {
    throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  }
  return {
    ownerId: question.authorId,
    syncKind: "stream.question.sync",
    syncId: question.id,
    syncAuthorId: question.authorId,
  };
}

async function resolveTarget(
  connection: QueryReader,
  target: Target,
  lock = false,
): Promise<TargetContext> {
  if (target.targetType === "question") {
    return readQuestionTarget(connection, target.targetId, lock);
  }
  if (target.targetType === "post") {
    const query = connection
      .select({ id: posts.id, authorId: posts.authorId })
      .from(posts)
      .where(eq(posts.id, target.targetId))
      .limit(1);
    const [post] = await (lock ? query.for("no key update") : query);
    if (!post) {
      throw new ApiError(404, "Post not found", "POST_NOT_FOUND");
    }
    return {
      ownerId: post.authorId,
      syncKind: "stream.post.sync",
      syncId: post.id,
      syncAuthorId: post.authorId,
    };
  }

  const [reference] = await connection
    .select({ questionId: answers.questionId })
    .from(answers)
    .where(eq(answers.id, target.targetId))
    .limit(1);
  if (!reference) {
    throw new ApiError(404, "Answer not found", "ANSWER_NOT_FOUND");
  }
  const questionContext = await readQuestionTarget(
    connection,
    reference.questionId,
    lock,
  );
  const answerQuery = connection
    .select({ id: answers.id, authorId: answers.authorId })
    .from(answers)
    .where(and(
      eq(answers.id, target.targetId),
      eq(answers.questionId, reference.questionId),
    ))
    .limit(1);
  const [answer] = await (lock ? answerQuery.for("no key update") : answerQuery);
  if (!answer) {
    throw new ApiError(404, "Answer not found", "ANSWER_NOT_FOUND");
  }
  return { ...questionContext, ownerId: answer.authorId };
}

async function readParentComment(
  connection: QueryReader,
  target: Target,
  parentCommentId: string,
  lock = false,
) {
  const query = connection
    .select({ id: comments.id, authorId: comments.authorId })
    .from(comments)
    .where(and(
      eq(comments.id, parentCommentId),
      targetCondition(target),
    ))
    .limit(1);
  const [parent] = await (lock ? query.for("key share") : query);
  if (!parent) {
    throw new ApiError(400, "Parent comment does not exist for this target", "INVALID_PARENT_COMMENT");
  }
  return parent;
}

function decodeCommentCursor(value: string): CommentCursorInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));
  } catch {
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }
  return validate(commentCursorSchema, parsed);
}

function encodeCommentCursor(comment: Comment): string {
  const cursor: CommentCursorInput = {
    id: comment.id,
    targetType: comment.targetType,
    targetId: comment.targetId,
    parentCommentId: comment.parentCommentId,
    createdAt: comment.createdAt,
  };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function listComments(
  filters: CommentFiltersInput,
): Promise<Page<Comment>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const parentCommentId = filters.parentCommentId ?? null;
  await resolveTarget(db, filters);
  if (parentCommentId) {
    await readParentComment(db, filters, parentCommentId);
  }
  const conditions: SQL[] = [
    targetCondition(filters),
    parentCommentId
      ? eq(comments.parentCommentId, parentCommentId)
      : isNull(comments.parentCommentId),
  ];
  if (filters.cursor) {
    const cursor = decodeCommentCursor(filters.cursor);
    if (
      cursor.targetType !== filters.targetType ||
      cursor.targetId !== filters.targetId ||
      cursor.parentCommentId !== parentCommentId
    ) {
      throw new ApiError(400, "Cursor does not belong to this comment thread", "INVALID_CURSOR");
    }
    conditions.push(parentCommentId
      ? sql`(${comments.createdAt}, ${comments.id}) > (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`
      : sql`(${comments.createdAt}, ${comments.id}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`);
  }
  const ordering = parentCommentId
    ? [asc(comments.createdAt), asc(comments.id)]
    : [desc(comments.createdAt), desc(comments.id)];
  const rows = await db
    .select(commentSelection())
    .from(comments)
    .where(and(...conditions))
    .orderBy(...ordering)
    .limit(limit + 1);
  return paginate(rows, limit, encodeCommentCursor);
}

async function ensureCommentActor(tx: Transaction, userId: string) {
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

async function lockExistingComment(tx: Transaction, commentId: string) {
  const [reference] = await tx
    .select(commentTargetSelection)
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  if (!reference) {
    throw new ApiError(404, "Comment not found", "COMMENT_NOT_FOUND");
  }
  const context = await resolveTarget(tx, reference, true);
  const [comment] = await tx
    .select({ id: comments.id, authorId: comments.authorId })
    .from(comments)
    .where(and(eq(comments.id, commentId), targetCondition(reference)))
    .limit(1)
    .for("no key update");
  if (!comment) {
    throw new ApiError(404, "Comment not found", "COMMENT_NOT_FOUND");
  }
  return { comment, context };
}

function ensureCommentOwner(authorId: string, userId: string) {
  if (authorId !== userId) {
    throw new ApiError(403, "You are not authorized to modify this comment", "COMMENT_FORBIDDEN");
  }
}

async function queueContentSync(tx: Transaction, context: TargetContext) {
  const payload = context.syncKind === "stream.question.sync"
    ? { questionId: context.syncId, authorId: context.syncAuthorId }
    : { postId: context.syncId, authorId: context.syncAuthorId };
  await tx.insert(outboxJobs).values({
    kind: context.syncKind,
    dedupeKey: `${context.syncKind}:${context.syncId}:${randomUUID()}`,
    payload,
  });
}

export async function createComment(
  userId: string,
  input: CreateCommentInput,
): Promise<Comment> {
  return db.transaction(async (tx) => {
    await ensureCommentActor(tx, userId);
    const context = await resolveTarget(tx, input, true);
    const parentCommentId = input.parentCommentId ?? null;
    let parentAuthorId: string | null = null;
    if (parentCommentId) {
      const parent = await readParentComment(tx, input, parentCommentId, true);
      parentAuthorId = parent.authorId;
    }
    const [comment] = await tx.insert(comments).values({
      authorId: userId,
      ...targetColumns(input),
      parentCommentId,
      content: input.content,
    }).returning({ id: comments.id });
    if (!comment) {
      throw new ApiError(500, "Failed to create comment", "COMMENT_CREATE_FAILED");
    }
    const recipientId = parentAuthorId ?? context.ownerId;
    if (recipientId !== userId) {
      await tx.insert(notifications).values({
        userId: recipientId,
        actorId: userId,
        kind: parentCommentId ? "comment_reply" : "content_comment",
        message: parentCommentId
          ? "Someone replied to your comment."
          : "Someone commented on your content.",
        link: null,
      });
    }
    await queueContentSync(tx, context);
    return readComment(tx, comment.id);
  });
}

export async function updateComment(
  commentId: string,
  userId: string,
  input: UpdateCommentInput,
): Promise<Comment> {
  return db.transaction(async (tx) => {
    const { comment, context } = await lockExistingComment(tx, commentId);
    ensureCommentOwner(comment.authorId, userId);
    await tx.update(comments).set({
      content: input.content,
      updatedAt: new Date(),
    }).where(eq(comments.id, commentId));
    await queueContentSync(tx, context);
    return readComment(tx, commentId);
  });
}

export async function deleteComment(
  commentId: string,
  userId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const { comment, context } = await lockExistingComment(tx, commentId);
    ensureCommentOwner(comment.authorId, userId);
    await tx.delete(comments).where(eq(comments.id, commentId));
    await queueContentSync(tx, context);
  });
}
