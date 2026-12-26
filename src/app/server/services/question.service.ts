import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  answers,
  bookmarks,
  comments,
  notifications,
  outboxJobs,
  profiles,
  publicMedia,
  questionImages,
  questionTags,
  questionVotes,
  reposts,
  questions,
  tags,
} from "@/db/schema";
import { ApiError } from "@/app/server/utils/api-error";
import { DEFAULT_PAGE_SIZE, paginate } from "@/app/server/utils/pagination";
import { validate } from "@/app/server/utils/validation";
import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";
import {
  resolveContentWrite,
} from "@/app/server/utils/rich-text";
import {
  questionCursorSchema,
  type CreateQuestionInput,
  type QuestionCursorInput,
  type QuestionFiltersInput,
  type UpdateQuestionInput,
} from "@/validation/question.validation";
import type {
  Page,
  Question,
  QuestionViewResult,
  VoteResult,
} from "@/types/api";
import {
  enqueueRepostCleanupForTarget,
} from "@/app/server/jobs/repost-sync";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const score = sql<number>`
COALESCE(
  (
    SELECT SUM(${questionVotes.vote}) FROM ${questionVotes} 
    WHERE ${questionVotes.questionId} = ${questions.id}
  )  , 0)::int`;

function selection(viewerId: string) {
  return {
    id: questions.id,
    contentType: sql<"doubt">`'doubt'::text`,
    authorId: questions.authorId,
    title: questions.title,
    description: questions.description,
    views: questions.views,
    createdAt: sql<string>`
    to_char(
      ${questions.createdAt} AT TIME ZONE 'UTC',
       'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )`,
    updatedAt: sql<string>`
    to_char(
      ${questions.updatedAt} AT TIME ZONE 'UTC',
       'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      )`,
    tags: sql<string[]>`
    ARRAY(
    SELECT ${tags.name} FROM ${questionTags} 
    INNER JOIN ${tags} ON ${questionTags.tagId} = ${tags.id} 
    WHERE ${questionTags.questionId} = ${questions.id} 
    ORDER BY ${tags.name}
    )`,
    imageIds: sql<string[]>`
    ARRAY(
      SELECT ${questionImages.mediaId} FROM ${questionImages} 
      WHERE ${questionImages.questionId} = ${questions.id} 
      ORDER BY ${questionImages.position}
      )`,
    imageUrls: sql<string[]>`
    ARRAY(
      SELECT ${publicMedia.url} FROM ${questionImages}
       INNER JOIN ${publicMedia} ON ${questionImages.mediaId} = ${publicMedia.id}
        WHERE ${questionImages.questionId} = ${questions.id} 
        ORDER BY ${questionImages.position}
      )`,
    votes: score,
    viewerVote: sql<-1 | 0 | 1>`
    COALESCE(
    (
    SELECT ${questionVotes.vote} FROM ${questionVotes} 
    WHERE ${questionVotes.questionId} = ${questions.id}
     AND ${questionVotes.userId} = ${viewerId}
    ), 0)::int`,
    answerCount: sql<number>`
    (
      SELECT COUNT(*)::int 
      FROM ${answers} 
      WHERE ${answers.questionId} = ${questions.id}
      )`,
    commentCount: sql<number>`
    (
      SELECT COUNT(*)::int 
      FROM ${comments} 
      WHERE ${comments.questionId} = ${questions.id}
      )`,
    acceptedAnswerId: sql<string | null>`
    (
      SELECT ${answers.id} FROM ${answers} 
      WHERE ${answers.questionId} = ${questions.id} 
      AND ${answers.acceptedAt} 
      IS NOT NULL LIMIT 1
      )`,
    bookmarked: sql<boolean>`
    EXISTS (
      SELECT 1 FROM ${bookmarks} 
      WHERE ${bookmarks.questionId} = ${questions.id} 
      AND ${bookmarks.userId} = ${viewerId}
      )`,
    repostCount: sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${reposts}
        WHERE ${reposts.questionId} = ${questions.id}
      )
    `,
    reposted: sql<boolean>`
      EXISTS (
        SELECT 1
        FROM ${reposts}
        WHERE ${reposts.questionId} = ${questions.id}
        AND ${reposts.userId} = ${viewerId}
      )
    `,
  };
}

export async function findQuestionById(
  id: string,
  viewerId: string,
): Promise<Question> {
  const [row] = await db
    .select({
      ...selection(viewerId),

      descriptionDocument:
        questions.descriptionDocument,
    })
    .from(questions)
    .where(eq(questions.id, id))
    .limit(1);
  if (!row) throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  return row;
}

function decodeCursor(value: string): QuestionCursorInput {
  try {
    return validate(
      questionCursorSchema,
      JSON.parse(Buffer.from(value, "base64url").toString()),
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Invalid pagination cursor", "INVALID_CURSOR");
  }
}

export async function listQuestions(
  viewerId: string,
  filters: QuestionFiltersInput,
): Promise<Page<Question>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const sort = filters.sort ?? "newest";
  const conditions: SQL[] = [];
  if (filters.authorId)
    conditions.push(eq(questions.authorId, filters.authorId));
  if (filters.tag)
    conditions.push(
      sql`
      EXISTS (
        SELECT 1 FROM ${questionTags} 
        INNER JOIN ${tags} ON ${questionTags.tagId} = ${tags.id} 
        WHERE ${questionTags.questionId} = ${questions.id} 
        AND ${tags.name} = ${filters.tag}
        )`,
    );
  if (sort === "unanswered")
    conditions.push(
      sql`
      NOT EXISTS (
        SELECT 1 FROM ${answers} 
        WHERE ${answers.questionId} = ${questions.id}
        )`,
    );
  if (filters.cursor) {
    const c = decodeCursor(filters.cursor);
    if (
      c.sort !== sort ||
      c.tag !== filters.tag ||
      c.authorId !== filters.authorId
    )
      throw new ApiError(
        400,
        "Cursor does not match the current filters",
        "INVALID_CURSOR",
      );
    conditions.push(
      sort === "popular"
        ? sql`
        (${score}, ${questions.createdAt}, ${questions.id}) < 
          (${c.votes}::int, ${c.createdAt}::timestamptz, ${c.id}::uuid)`
        : sql`(${questions.createdAt}, ${questions.id}) < 
          (${c.createdAt}::timestamptz, ${c.id}::uuid)`,
    );
  }
  const rows = await db
    .select(selection(viewerId))
    .from(questions)
    .where(and(...conditions))
    .orderBy(
      ...(sort === "popular"
        ? [desc(score), desc(questions.createdAt), desc(questions.id)]
        : [desc(questions.createdAt), desc(questions.id)]),
    )
    .limit(limit + 1);
  return paginate(rows, limit, (q) =>
    Buffer.from(
      JSON.stringify({
        id: q.id,
        createdAt: q.createdAt,
        votes: q.votes,
        sort,
        tag: filters.tag,
        authorId: filters.authorId,
      } satisfies QuestionCursorInput),
    ).toString("base64url"),
  );
}

async function ensureActor(tx: Tx, userId: string) {
  const [p] = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1)
    .for("key share");
  if (!p)
    throw new ApiError(404, "Your profile was not found", "PROFILE_NOT_FOUND");
}
async function lockQuestion(tx: Tx, id: string) {
  const [q] = await tx
    .select({ id: questions.id, authorId: questions.authorId })
    .from(questions)
    .where(eq(questions.id, id))
    .limit(1)
    .for("no key update");
  if (!q) throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  return q;
}
async function replaceTags(tx: Tx, questionId: string, names: string[]) {
  const sorted = [...names].sort();
  if (sorted.length)
    await tx
      .insert(tags)
      .values(sorted.map((name) => ({ name })))
      .onConflictDoNothing({ target: tags.name });
  await tx.delete(questionTags).where(eq(questionTags.questionId, questionId));
  if (!sorted.length) return;
  const resolved = await tx
    .select({ id: tags.id })
    .from(tags)
    .where(inArray(tags.name, sorted));
  if (resolved.length !== sorted.length)
    throw new ApiError(
      500,
      "Failed to resolve question tags",
      "QUESTION_TAGS_ERROR",
    );
  await tx
    .insert(questionTags)
    .values(resolved.map(({ id }) => ({ questionId, tagId: id })));
}
async function syncJob(tx: Tx, id: string, authorId: string) {
  await tx.insert(outboxJobs).values({
    kind: "stream.question.sync",
    dedupeKey: `stream.question.sync:${id}:${randomUUID()}`,
    payload: { questionId: id, authorId },
  });
}
function noAttachments(ids?: string[]) {
  if (ids?.length)
    throw new ApiError(
      400,
      "Image attachments are currently unavailable",
      "IMAGE_UPLOAD_DEFERRED",
    );
}

export async function createQuestion(
  userId: string,
  input: CreateQuestionInput,
): Promise<Question> {
  noAttachments(input.imageIds);
  const body = resolveContentWrite(
    input.description,
    input.descriptionDocument,
    VALIDATION_LIMITS.questionDescription,
  );
  const id = await db.transaction(async (tx) => {
    await ensureActor(tx, userId);
    const [q] = await tx
      .insert(questions)
      .values({
        authorId: userId,
        title: input.title,
        description: body.text,
        descriptionDocument: body.document,
      })
      .returning({ id: questions.id });
    if (!q)
      throw new ApiError(
        500,
        "Failed to create question",
        "QUESTION_CREATE_FAILED",
      );
    await replaceTags(tx, q.id, input.tags);
    await syncJob(tx, q.id, userId);
    return q.id;
  });
  return findQuestionById(id, userId);
}
export async function updateQuestion(
  id: string,
  userId: string,
  input: UpdateQuestionInput,
): Promise<Question> {
  noAttachments(input.imageIds);
  const body = resolveContentWrite(
    input.description,
    input.descriptionDocument,
    VALIDATION_LIMITS.questionDescription,
  );
  await db.transaction(async (tx) => {
    const q = await lockQuestion(tx, id);
    if (q.authorId !== userId)
      throw new ApiError(
        403,
        "You are not authorized to modify this question",
        "QUESTION_FORBIDDEN",
      );
    const patch: Partial<typeof questions.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) patch.title = input.title;
    if (body !== undefined) {
      patch.description = body.text;
      patch.descriptionDocument = body.document;
    }

    await tx.update(questions).set(patch).where(eq(questions.id, id));

    if (input.tags !== undefined) await replaceTags(tx, id, input.tags);
    // Empty imageIds removes relationships; omitted imageIds preserves them.
    if (input.imageIds !== undefined) {
      await tx.delete(questionImages).where(eq(questionImages.questionId, id));
    }

    await syncJob(tx, id, q.authorId);
  });
  return findQuestionById(id, userId);
}
export async function deleteQuestion(
  id: string,
  userId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const q = await lockQuestion(tx, id);
    if (q.authorId !== userId)
      throw new ApiError(
        403,
        "You are not authorized to modify this question",
        "QUESTION_FORBIDDEN",
      );
    await enqueueRepostCleanupForTarget(
      tx,
      "question",
      id,
    );
    await tx.delete(questions).where(eq(questions.id, id));
    await syncJob(tx, id, q.authorId);
  });
}
export async function incrementQuestionViews(
  id: string,
): Promise<QuestionViewResult> {
  const [q] = await db
    .update(questions)
    .set({
      views: sql`CASE WHEN ${questions.views} < 2147483647 THEN ${questions.views} + 1 ELSE ${questions.views} END`,
    })
    .where(eq(questions.id, id))
    .returning({ views: questions.views });
  if (!q) throw new ApiError(404, "Question not found", "QUESTION_NOT_FOUND");
  return q;
}
export async function setQuestionVote(
  id: string,
  userId: string,
  vote: -1 | 0 | 1,
): Promise<VoteResult> {
  return db.transaction(async (tx) => {
    await ensureActor(tx, userId);
    const q = await lockQuestion(tx, id);
    if (q.authorId === userId)
      throw new ApiError(
        400,
        "You cannot vote on your own question",
        "SELF_VOTE_NOT_ALLOWED",
      );
    const cond = and(
      eq(questionVotes.questionId, id),
      eq(questionVotes.userId, userId),
    );
    const [old] = await tx
      .select({ vote: questionVotes.vote })
      .from(questionVotes)
      .where(cond)
      .limit(1);
    if ((old?.vote ?? 0) !== vote) {
      if (!vote) await tx.delete(questionVotes).where(cond);
      else
        await tx
          .insert(questionVotes)
          .values({ questionId: id, userId, vote })
          .onConflictDoUpdate({
            target: [questionVotes.questionId, questionVotes.userId],
            set: { vote },
          });
      if (vote === 1)
        await tx.insert(notifications).values({
          userId: q.authorId,
          actorId: userId,
          kind: "question_upvote",
          message: "Someone upvoted your question.",
          link: null,
        });
      await syncJob(tx, id, q.authorId);
    }
    const [res] = await tx
      .select({
        votes: sql<number>`COALESCE(SUM(${questionVotes.vote}), 0)::int`,
      })
      .from(questionVotes)
      .where(eq(questionVotes.questionId, id));
    return { votes: res?.votes ?? 0, viewerVote: vote };
  });
}

export async function findQuestionsByIds(
  ids: string[],
  viewerId: string,
): Promise<Question[]> {
  if (!ids.length) {
    return [];
  }

  return db
    .select(selection(viewerId))
    .from(questions)
    .where(inArray(questions.id, [...new Set(ids)]));
}
