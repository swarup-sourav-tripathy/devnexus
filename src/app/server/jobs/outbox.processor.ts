import {
  and,
  asc,
  eq,
  inArray,
  lt,
  sql,
} from "drizzle-orm";

import { db } from "@/db/connection";
import { outboxJobs } from "@/db/schema";

import {
  OUTBOX_CONFIG,
  STREAM_JOB_KINDS,
  getRetryDelay,
} from "./outbox.config";

export type OutboxJob =
  typeof outboxJobs.$inferSelect;

function streamJobsFilter() {
  return inArray(
    outboxJobs.kind,
    [...STREAM_JOB_KINDS],
  );
}

function ownedJobFilter(job: OutboxJob) {
  return and(
    eq(outboxJobs.id, job.id),
    eq(outboxJobs.status, "processing"),
    eq(outboxJobs.attempts, job.attempts),
  );
}

// Recover jobs left behind by crashed workers.
export async function claimStreamJob(): Promise<OutboxJob | null> {
  return db.transaction(async (tx) => {
    // Serialize the claim operation across worker instances.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(114539, 1024)`,
    );

    await tx
      .update(outboxJobs)
      .set({
        status: sql`
          CASE
            WHEN ${outboxJobs.attempts} >=
              ${OUTBOX_CONFIG.maxAttempts}
            THEN 'failed'::public.job_status
            ELSE 'pending'::public.job_status
          END
        `,
        lockedAt: null,
        availableAt: sql`now()`,
        updatedAt: sql`now()`,
        lastError: "Recovered expired worker lock",
      })
      .where(
        and(
          streamJobsFilter(),
          eq(outboxJobs.status, "processing"),
          sql`
            (
              ${outboxJobs.lockedAt} IS NULL
              OR ${outboxJobs.lockedAt} <
                now() -
                (
                  ${OUTBOX_CONFIG.lockTimeoutMs}::double precision
                  * interval '1 millisecond'
                )
            )
          `,
        ),
      );

    // For our current scale, allow only one active
    // Stream synchronization job at a time.
    const [activeJob] = await tx
      .select({
        id: outboxJobs.id,
      })
      .from(outboxJobs)
      .where(
        and(
          streamJobsFilter(),
          eq(outboxJobs.status, "processing"),
        ),
      )
      .limit(1);

    if (activeJob) {
      return null;
    }

    const [job] = await tx
      .select()
      .from(outboxJobs)
      .where(
        and(
          streamJobsFilter(),
          eq(outboxJobs.status, "pending"),

          sql`${outboxJobs.availableAt} <= now()`,

          lt(
            outboxJobs.attempts,
            OUTBOX_CONFIG.maxAttempts,
          ),
        ),
      )
      .orderBy(
        asc(outboxJobs.availableAt),
        asc(outboxJobs.createdAt),
        asc(outboxJobs.id),
      )
      .limit(1)
      .for("update", {
        skipLocked: true,
      });

    if (!job) {
      return null;
    }

    const [claimedJob] = await tx
      .update(outboxJobs)
      .set({
        status: "processing",
        attempts: sql`${outboxJobs.attempts} + 1`,
        lockedAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(outboxJobs.id, job.id))
      .returning();

    return claimedJob ?? null;
  });
}

// Keep the processing lock alive for long-running jobs.
export async function refreshJobLock(
  job: OutboxJob,
): Promise<boolean> {
  const [updated] = await db
    .update(outboxJobs)
    .set({
      lockedAt: sql`now()`,
      updatedAt: sql`now()`,
    })
    .where(ownedJobFilter(job))
    .returning({
      id: outboxJobs.id,
    });

  return Boolean(updated);
}

export async function completeJob(
  job: OutboxJob,
): Promise<boolean> {
  const [completed] = await db
    .update(outboxJobs)
    .set({
      status: "completed",
      lockedAt: null,
      lastError: null,
      updatedAt: sql`now()`,
    })
    .where(ownedJobFilter(job))
    .returning({
      id: outboxJobs.id,
    });

  return Boolean(completed);
}

export async function failJob(
  job: OutboxJob,
  error: unknown,
  retryable = true,
) {
  const maxAttemptsReached =
    job.attempts >= OUTBOX_CONFIG.maxAttempts;

  const shouldRetry =
    retryable && !maxAttemptsReached;

  const errorMessage =
    error instanceof Error
      ? error.message.slice(0, 2000)
      : "Unknown job processing error";

  const delay = getRetryDelay(job.attempts);

  const [updated] = await db
    .update(outboxJobs)
    .set({
      status: shouldRetry ? "pending" : "failed",

      lockedAt: null,

      lastError: errorMessage,

      availableAt: shouldRetry
        ? sql`
            now() + (
              ${delay}::double precision
              * interval '1 millisecond'
            )
          `
        : sql`now()`,

      updatedAt: sql`now()`,
    })
    .where(ownedJobFilter(job))
    .returning({
      id: outboxJobs.id,
      status: outboxJobs.status,
    });

  return updated ?? null;
}