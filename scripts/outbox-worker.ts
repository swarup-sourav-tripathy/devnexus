import { closeDatabase } from "../src/db/connection";

import { runOutboxWorker } from "../src/app/server/jobs/outbox.worker";

const controller = new AbortController();

function shutdown(signal: string) {
  console.log(
    `[OUTBOX] Received ${signal}. Shutting down...`,
  );

  controller.abort();
}

process.once("SIGINT", () => shutdown("SIGINT"));

process.once("SIGTERM", () => shutdown("SIGTERM"));

async function main() {
  try {
    await runOutboxWorker(controller.signal);
  } catch (error) {
    console.error(
      "[OUTBOX] Fatal error:",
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