import "server-only";

import { randomUUID } from "node:crypto";

import {
  and,
  desc,
  eq,
  ne,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  questions,
  answers,
  answerImages,
  answerVotes,
  publicMedia,
  comments,
  notifications,
  outboxJobs,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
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
  answerCursorSchema,
  type AnswerCursorInput,
  type AnswerFiltersInput,
  type CreateAnswerBody,
  type UpdateAnswerInput,
} from "@/validation/answer.validation";

import type {
  Answer,
  Page,
  VoteResult,
} from "@/types/api";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type QueryReader = Pick<typeof db, "select">;

const answerScore = sql<number>`
  COALESCE(
    (
      SELECT SUM(${answerVotes.vote})
      FROM ${answerVotes}
      WHERE ${answerVotes.answerId} = ${answers.id}
    ),
    0
  )::int
`;

const answerAccepted = sql<boolean>`
  (${answers.acceptedAt} IS NOT NULL)
`;

function answerSelection(viewerId: string) {
  return {
    id: answers.id,
    questionId: answers.questionId,
    authorId: answers.authorId,
    author: {
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    },
    content: answers.content,
    contentDocument: answers.contentDocument,
    accepted: answerAccepted,
    acceptedAt: sql<string | null>`
      to_char(
        ${answers.acceptedAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    votes: answerScore,
    viewerVote: sql<-1 | 0 | 1>`
      COALESCE(
        (
          SELECT ${answerVotes.vote}
          FROM ${answerVotes}
          WHERE ${answerVotes.answerId} = ${answers.id}
          AND ${answerVotes.userId} = ${viewerId}
        ),
        0
      )::int
    `,
    imageIds: sql<string[]>`
      ARRAY(
        SELECT ${answerImages.mediaId}
        FROM ${answerImages}
        WHERE ${answerImages.answerId} = ${answers.id}
        ORDER BY ${answerImages.position}
      )
    `,
    imageUrls: sql<string[]>`
      ARRAY(
        SELECT ${publicMedia.url}
        FROM ${answerImages}
        INNER JOIN ${publicMedia}
          ON ${answerImages.mediaId} = ${publicMedia.id}
        WHERE ${answerImages.answerId} = ${answers.id}
        ORDER BY ${answerImages.position}
      )
    `,
    commentCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${comments}
        WHERE ${comments.answerId} = ${answers.id}
      )
    `,
    createdAt: sql<string>`
      to_char(
        ${answers.createdAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
    updatedAt: sql<string>`
      to_char(
        ${answers.updatedAt} AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )
    `,
  };
}

async function readAnswer(
  connection: QueryReader,
  answerId: string,
  viewerId: string,
): Promise<Answer> {
  const [answer] = await connection
    .select(answerSelection(viewerId))
    .from(answers)
    .innerJoin(
      profiles,
      eq(answers.authorId, profiles.id),
    )
    .where(eq(answers.id, answerId))
    .limit(1);

  if (!answer) {
    throw new ApiError(404, "Answer not found", "ANSWER_NOT_FOUND");
  }

  return answer;
}

async function ensureQuestionExists(questionId: string) {
  const [question] = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.id, questionId))
    .limit(1);

  if (!question) {
    throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  }
}

function decodeAnswerCursor(value: string): AnswerCursorInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));
  } catch {
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }
  return validate(answerCursorSchema, parsed);
}

function encodeAnswerCursor(answer: Answer): string {
  const cursor: AnswerCursorInput = {
    id: answer.id,
    questionId: answer.questionId,
    accepted: answer.accepted,
    votes: answer.votes,
    createdAt: answer.createdAt,
  };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function listAnswers(
  questionId: string,
  viewerId: string,
  filters: AnswerFiltersInput,
): Promise<Page<Answer>> {
  await ensureQuestionExists(questionId);
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const conditions: SQL[] = [eq(answers.questionId, questionId)];

  if (filters.cursor) {
    const cursor = decodeAnswerCursor(filters.cursor);
    if (cursor.questionId.toLowerCase() !== questionId.toLowerCase()) {
      throw new ApiError(400, "Cursor does not belong to this question", "INVALID_CURSOR");
    }
    conditions.push(sql`
      (
        ${answerAccepted},
        ${answerScore},
        ${answers.createdAt},
        ${answers.id}
      ) < (
        ${cursor.accepted}::boolean,
        ${cursor.votes}::int,
        ${cursor.createdAt}::timestamptz,
        ${cursor.id}::uuid
      )
    `);
  }

  const rows = await db
    .select(answerSelection(viewerId))
    .from(answers)
    .innerJoin(
      profiles,
      eq(answers.authorId, profiles.id),
    )
    .where(and(...conditions))
    .orderBy(
      desc(answerAccepted),
      desc(answerScore),
      desc(answers.createdAt),
      desc(answers.id),
    )
    .limit(limit + 1);

  return paginate(rows, limit, encodeAnswerCursor);
}

export async function findAnswerById(
  answerId: string,
  viewerId: string,
): Promise<Answer> {
  return readAnswer(
    db,
    answerId,
    viewerId,
  );
}

async function ensureAnswerActor(tx: Transaction, userId: string) {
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

async function lockQuestion(tx: Transaction, questionId: string) {
  const [question] = await tx
    .select({ id: questions.id, authorId: questions.authorId })
    .from(questions)
    .where(eq(questions.id, questionId))
    .limit(1)
    .for("no key update");
  if (!question) {
    throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  }
  return question;
}

async function lockAnswerWithQuestion(tx: Transaction, answerId: string) {
  const [reference] = await tx
    .select({ questionId: answers.questionId })
    .from(answers)
    .where(eq(answers.id, answerId))
    .limit(1);
  if (!reference) {
    throw new ApiError(404, "Answer not found", "ANSWER_NOT_FOUND");
  }
  const question = await lockQuestion(tx, reference.questionId);
  const [answer] = await tx
    .select({
      id: answers.id,
      questionId: answers.questionId,
      authorId: answers.authorId,
      acceptedAt: answers.acceptedAt,
    })
    .from(answers)
    .where(and(eq(answers.id, answerId), eq(answers.questionId, question.id)))
    .limit(1)
    .for("no key update");
  if (!answer) {
    throw new ApiError(404, "Answer not found", "ANSWER_NOT_FOUND");
  }
  return { question, answer };
}

function ensureAnswerOwner(authorId: string, userId: string) {
  if (authorId !== userId) {
    throw new ApiError(403, "You are not authorized to modify this answer", "ANSWER_FORBIDDEN");
  }
}

async function queueQuestionSync(tx: Transaction, questionId: string, authorId: string) {
  await tx.insert(outboxJobs).values({
    kind: "stream.question.sync",
    dedupeKey: `stream.question.sync:${questionId}:${randomUUID()}`,
    payload: { questionId, authorId },
  });
}

function ensureAttachmentsDeferred(imageIds?: string[]) {
  if (imageIds?.length) {
    throw new ApiError(400, "Image attachments are currently unavailable", "IMAGE_UPLOAD_DEFERRED");
  }
}

export async function createAnswer(
  questionId: string,
  userId: string,
  input: CreateAnswerBody,
): Promise<Answer> {
  ensureAttachmentsDeferred(input.imageIds);
  const body = resolveContentWrite(
    input.content,
    input.contentDocument,
    VALIDATION_LIMITS.answerContent,
  );
  return db.transaction(async (tx) => {
    await ensureAnswerActor(tx, userId);
    const question = await lockQuestion(tx, questionId);
    const [answer] = await tx.insert(answers).values({
      questionId,
      authorId: userId,
      content: body.text,
      contentDocument: body.document,
    }).returning({ id: answers.id });
    if (!answer) {
      throw new ApiError(500, "Failed to create answer", "ANSWER_CREATE_FAILED");
    }
    if (question.authorId !== userId) {
      await tx.insert(notifications).values({
        userId: question.authorId,
        actorId: userId,
        kind: "question_answered",
        message: "Someone answered your question.",
        link:
          `/questions/${questionId}?answer=${answer.id}#answer-${answer.id}`,
      });
    }
    await queueQuestionSync(tx, question.id, question.authorId);
    return readAnswer(tx, answer.id, userId);
  });
}

export async function updateAnswer(
  answerId: string,
  userId: string,
  input: UpdateAnswerInput,
): Promise<Answer> {
  ensureAttachmentsDeferred(input.imageIds);
  const body = resolveContentWrite(
    input.content,
    input.contentDocument,
    VALIDATION_LIMITS.answerContent,
  );
  return db.transaction(async (tx) => {
    const { question, answer } = await lockAnswerWithQuestion(tx, answerId);
    ensureAnswerOwner(answer.authorId, userId);
    const patch: Partial<
      typeof answers.$inferInsert
    > = {
      updatedAt: new Date(),
    };

    if (body !== undefined) {
      patch.content = body.text;
      patch.contentDocument = body.document;
    }

    await tx
      .update(answers)
      .set(patch)
      .where(eq(answers.id, answerId));
    if (input.imageIds !== undefined) {
      await tx.delete(answerImages).where(eq(answerImages.answerId, answerId));
    }
    await queueQuestionSync(tx, question.id, question.authorId);
    return readAnswer(tx, answerId, userId);
  });
}

export async function deleteAnswer(answerId: string, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const { question, answer } = await lockAnswerWithQuestion(tx, answerId);
    ensureAnswerOwner(answer.authorId, userId);
    await tx.delete(answers).where(eq(answers.id, answerId));
    await queueQuestionSync(tx, question.id, question.authorId);
  });
}

export async function setAnswerAccepted(
  answerId: string,
  userId: string,
  accepted: boolean,
): Promise<Answer> {
  return db.transaction(async (tx) => {
    const { question, answer } = await lockAnswerWithQuestion(tx, answerId);
    if (question.authorId !== userId) {
      throw new ApiError(403, "Only the question author can accept an answer", "ANSWER_ACCEPT_FORBIDDEN");
    }
    const currentlyAccepted = answer.acceptedAt !== null;
    if (currentlyAccepted === accepted) {
      return readAnswer(tx, answerId, userId);
    }
    const now = new Date();
    if (accepted) {
      await tx.update(answers).set({ acceptedAt: null, updatedAt: now }).where(and(
        eq(answers.questionId, question.id),
        ne(answers.id, answerId),
        isNotNull(answers.acceptedAt),
      ));
      await tx.update(answers).set({ acceptedAt: now, updatedAt: now }).where(eq(answers.id, answerId));
      if (answer.authorId !== userId) {
        await tx.insert(notifications).values({
          userId: answer.authorId,
          actorId: userId,
          kind: "answer_accepted",
          message: "Your answer was accepted by the question author.",
          link:
            `/questions/${question.id}?answer=${answer.id}#answer-${answer.id}`,
        });
      }
    } else {
      await tx.update(answers).set({ acceptedAt: null, updatedAt: now }).where(eq(answers.id, answerId));
    }
    await queueQuestionSync(tx, question.id, question.authorId);
    return readAnswer(tx, answerId, userId);
  });
}

export async function setAnswerVote(
  answerId: string,
  userId: string,
  vote: -1 | 0 | 1,
): Promise<VoteResult> {
  return db.transaction(async (tx) => {
    await ensureAnswerActor(tx, userId);
    const { question, answer } = await lockAnswerWithQuestion(tx, answerId);
    if (vote !== 0 && answer.authorId === userId) {
      throw new ApiError(400, "You cannot vote on your own answer", "SELF_VOTE_NOT_ALLOWED");
    }
    const voteCondition = and(eq(answerVotes.answerId, answerId), eq(answerVotes.userId, userId));
    const [existingVote] = await tx.select({ vote: answerVotes.vote }).from(answerVotes).where(voteCondition).limit(1);
    const previousVote = existingVote?.vote ?? 0;
    if (previousVote !== vote) {
      if (vote === 0) {
        await tx.delete(answerVotes).where(voteCondition);
      } else {
        await tx.insert(answerVotes).values({ answerId, userId, vote }).onConflictDoUpdate({
          target: [answerVotes.answerId, answerVotes.userId],
          set: { vote },
        });
      }
      if (vote === 1) {
        await tx.insert(notifications).values({
          userId: answer.authorId,
          actorId: userId,
          kind: "answer_upvote",
          message: "Someone upvoted your answer.",
          link:
            `/questions/${question.id}?answer=${answer.id}#answer-${answer.id}`,
        });
      }
      await queueQuestionSync(tx, question.id, question.authorId);
    }
    const [result] = await tx.select({
      votes: sql<number>`COALESCE(SUM(${answerVotes.vote}), 0)::int`,
    }).from(answerVotes).where(eq(answerVotes.answerId, answerId));
    return { votes: result?.votes ?? 0, viewerVote: vote };
  });
}
