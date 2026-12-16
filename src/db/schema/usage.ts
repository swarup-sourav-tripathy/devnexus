import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import { usageMetric } from "./enums";

// One row per owner, day (UTC), and feature. Increment atomically against
// the verified plan quota BEFORE costly work, not from client-reported usage.
export const usageCounters = pgTable(
  "usage_counters",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    metric: usageMetric("metric").notNull(),
    used: bigint("used", { mode: "number" }).default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.day, t.metric] }),
    check(
      "usage_counters_used_ck",
      sql`${t.used} BETWEEN 0 AND 9007199254740991`,
    ),
  ],
).enableRLS();
