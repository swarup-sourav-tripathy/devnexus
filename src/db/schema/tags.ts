import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Input should already be normalized by Zod.
    name: text("name").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "tags_name_ck",
      sql`char_length(${t.name}) BETWEEN 1 AND 35 AND ${t.name} = lower(${t.name})`,
    ),
  ],
).enableRLS();

export const profileTags = pgTable(
  "profile_tags",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.tagId] }),
    index("profile_tags_tag_idx").on(t.tagId),
  ],
).enableRLS();
