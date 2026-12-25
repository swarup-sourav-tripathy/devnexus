export const STREAM_JOB_KINDS = [
  "stream.profile.sync",
  "stream.follow.sync",
  "stream.question.sync",
  "stream.post.sync",
  "stream.repost.sync",
] as const;

export type StreamJobKind =
  (typeof STREAM_JOB_KINDS)[number];

export const OUTBOX_CONFIG = {
  maxAttempts: 5,

  idlePollMs: 5_000,

  errorPollMs: 10_000,

  initialRetryDelayMs: 5_000,

  maxRetryDelayMs: 300_000,

  lockTimeoutMs: 300_000,

  heartbeatIntervalMs: 30_000,
} as const;

export function getRetryDelay(attempts: number) {
  const delay = Math.min(
    OUTBOX_CONFIG.initialRetryDelayMs *
      2 ** Math.max(0, attempts - 1),
    OUTBOX_CONFIG.maxRetryDelayMs,
  );

  const jitter = Math.floor(Math.random() * 1000);

  return Math.min(
    delay + jitter,
    OUTBOX_CONFIG.maxRetryDelayMs,
  );
}
