import { setTimeout as delay } from "node:timers/promises";

import { OUTBOX_CONFIG } from "./outbox.config";

import {
  claimStreamJob,
  completeJob,
  failJob,
  refreshJobLock,
  type OutboxJob,
} from "./outbox.processor";

import {
  processStreamJob,
  InvalidStreamJobError,
} from "./stream.handler";

async function pause(
  milliseconds: number,
  signal: AbortSignal,
) {
  try {
    await delay(milliseconds, undefined, {
      signal,
    });
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
  }
}

async function executeJob(job: OutboxJob) {
  let lostLease = false;

  let heartbeat: Promise<void> | null = null;

  const heartbeatTimer = setInterval(() => {
    if (heartbeat || lostLease) {
      return;
    }

    heartbeat = (async () => {
      try {
        const refreshed =
          await refreshJobLock(job);

        if (!refreshed) {
          lostLease = true;
        }
      } catch {
        lostLease = true;

        console.error(
          `[OUTBOX] Failed to refresh lock for ${job.id}`,
        );
      }
    })().finally(() => {
      heartbeat = null;
    });
  }, OUTBOX_CONFIG.heartbeatIntervalMs);

  let failure: unknown;
  let failed = false;

  try {
    console.log(
      `[OUTBOX] Processing ${job.kind} | Attempt ${job.attempts}`,
    );

    await processStreamJob(job);
  } catch (error) {
    failed = true;
    failure = error;
  } finally {
    clearInterval(heartbeatTimer);

    if (heartbeat) {
      await heartbeat;
    }
  }

  // Do not update a job that is no longer owned
  // by this worker attempt.
  if (lostLease) {
    console.warn(
      `[OUTBOX] Job lease lost: ${job.id}`,
    );

    return;
  }

  if (!failed) {
    const completed = await completeJob(job);

    if (completed) {
      console.log(
        `[OUTBOX] Completed ${job.id}`,
      );
    } else {
      console.warn(
        `[OUTBOX] Completion rejected for ${job.id}`,
      );
    }

    return;
  }

  // Invalid payloads should not be retried.
  const retryable =
    !(failure instanceof InvalidStreamJobError);

  const result = await failJob(
    job,
    failure,
    retryable,
  );

  if (!result) {
    console.warn(
      `[OUTBOX] Job ownership lost: ${job.id}`,
    );

    return;
  }

  console.error(
    `[OUTBOX] ${job.id} marked as ${result.status}`,
  );
}

export async function runOutboxWorker(
  signal: AbortSignal,
) {
  console.log("[OUTBOX] Worker started");

  while (!signal.aborted) {
    try {
      const job = await claimStreamJob();

      if (!job) {
        await pause(
          OUTBOX_CONFIG.idlePollMs,
          signal,
        );

        continue;
      }

      await executeJob(job);
    } catch (error) {
      console.error(
        "[OUTBOX] Worker error:",
        error instanceof Error
          ? error.message
          : "Unknown error",
      );

      await pause(
        OUTBOX_CONFIG.errorPollMs,
        signal,
      );
    }
  }

  console.log("[OUTBOX] Worker stopped");
}