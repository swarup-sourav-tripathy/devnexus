import { randomUUID } from "node:crypto";

import {
  db,
  closeDatabase,
} from "../src/db/connection";

import {
  profiles,
  questions,
  posts,
  follows,
  outboxJobs,
} from "../src/db/schema";

import type {
  StreamJobKind,
} from "../src/app/server/jobs/outbox.config";

type JobInsert = typeof outboxJobs.$inferInsert;

const BATCH_SIZE = 100;

const dryRun = process.argv.includes("--dry-run");

async function backfillStream() {
  const runId = randomUUID();

  return db.transaction(async (tx) => {
    const profileRows = await tx
      .select({
        id: profiles.id,
      })
      .from(profiles);

    const questionRows = await tx
      .select({
        id: questions.id,
        authorId: questions.authorId,
        createdAt: questions.createdAt,
      })
      .from(questions);

    const postRows = await tx
      .select({
        id: posts.id,
        authorId: posts.authorId,
        createdAt: posts.createdAt,
      })
      .from(posts);

    const followRows = await tx
      .select({
        followerId: follows.followerId,
        followingId: follows.followingId,
      })
      .from(follows);

    const jobs: JobInsert[] = [];
    const initialTime = Date.now();

    function enqueue(
      kind: StreamJobKind,
      entityKey: string,
      payload: Record<string, unknown>,
    ) {
      jobs.push({
        kind,
        dedupeKey:
          `stream.backfill:${runId}:${kind}:${entityKey}`,
        payload,
        availableAt: new Date(
          initialTime + jobs.length,
        ),
      });
    }

    // 1. Synchronize existing users and interests.
    for (const profile of profileRows) {
      enqueue(
        "stream.profile.sync",
        profile.id,
        {
          userId: profile.id,
        },
      );
    }

    // 2. Combine community content chronologically.
    const content = [
      ...questionRows.map((question) => ({
        kind: "stream.question.sync" as const,
        id: question.id,
        createdAt: question.createdAt,
        payload: {
          questionId: question.id,
          authorId: question.authorId,
        },
      })),
      ...postRows.map((post) => ({
        kind: "stream.post.sync" as const,
        id: post.id,
        createdAt: post.createdAt,
        payload: {
          postId: post.id,
          authorId: post.authorId,
        },
      })),
    ].sort(
      (a, b) =>
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    );

    for (const item of content) {
      enqueue(
        item.kind,
        item.id,
        item.payload,
      );
    }

    // 3. Synchronize existing follow relationships.
    for (const follow of followRows) {
      enqueue(
        "stream.follow.sync",
        `${follow.followerId}:${follow.followingId}`,
        {
          followerId: follow.followerId,
          followingId: follow.followingId,
        },
      );
    }

    const summary = {
      profiles: profileRows.length,
      questions: questionRows.length,
      posts: postRows.length,
      follows: followRows.length,
      totalJobs: jobs.length,
    };

    if (dryRun) {
      return {
        ...summary,
        insertedJobs: 0,
      };
    }

    let insertedJobs = 0;

    // Insert outbox jobs in batches.
    for (
      let index = 0;
      index < jobs.length;
      index += BATCH_SIZE
    ) {
      const batch = jobs.slice(
        index,
        index + BATCH_SIZE,
      );

      const inserted = await tx
        .insert(outboxJobs)
        .values(batch)
        .onConflictDoNothing({
          target: outboxJobs.dedupeKey,
        })
        .returning({
          id: outboxJobs.id,
        });

      insertedJobs += inserted.length;
    }

    return {
      ...summary,
      insertedJobs,
    };
  });
}

async function main() {
  try {
    console.log(
      dryRun
        ? "[BACKFILL] Dry run started"
        : "[BACKFILL] Started",
    );

    const result = await backfillStream();

    console.table(result);

    console.log(
      dryRun
        ? "[BACKFILL] No jobs inserted"
        : "[BACKFILL] Jobs queued successfully",
    );
  } catch (error) {
    console.error(
      "[BACKFILL] Failed:",
      error instanceof Error
        ? error.message
        : "Unknown error",
    );

    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

void main();
