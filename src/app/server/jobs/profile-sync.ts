import "server-only";

import type { Database } from "@/db";

import { outboxJobs } from "@/db/schema";

type Transaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];

export async function enqueueInitialProfileSync(
  tx: Transaction,
  userId: string,
) {
  await tx
    .insert(outboxJobs)
    .values({
      kind: "stream.profile.sync",
      dedupeKey: `stream.profile.sync:initial:${userId}`,
      payload: {
        userId,
      },
    })
    .onConflictDoNothing({
      target: outboxJobs.dedupeKey,
    });
}
