import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { jobStatus } from "./enums";
import { timestamps } from "./shared";

// Transactional outbox: write jobs beside authoritative DB changes, then a
// trusted worker publishes to Stream, indexes embeddings or deletes external
// ImageKit assets. No owner FK: deletion/cleanup jobs must survive account delete.
export const outboxJobs = pgTable(
  "outbox_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: jobStatus("status").default("pending").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    availableAt: timestamp("available_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lastError: text("last_error"),
    ...timestamps(),
  },
  (t) => [
    index("outbox_jobs_ready_idx").on(t.status, t.availableAt),
    check("outbox_jobs_attempts_ck", sql`${t.attempts} >= 0`),
  ],
).enableRLS();
