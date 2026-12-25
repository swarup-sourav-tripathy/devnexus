import { sql } from "drizzle-orm";

import {
  check,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { profiles } from "./profiles";
import { questions } from "./questions";
import { posts } from "./posts";

export const reposts = pgTable(
  "reposts",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, {
        onDelete: "cascade",
      }),

    questionId: uuid("question_id")
      .references(() => questions.id, {
        onDelete: "cascade",
      }),

    postId: uuid("post_id")
      .references(() => posts.id, {
        onDelete: "cascade",
      }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },

  (t) => [
    check(
      "reposts_one_target_ck",
      sql`num_nonnulls(
        ${t.questionId},
        ${t.postId}
      ) = 1`,
    ),

    uniqueIndex("reposts_user_question_uq")
      .on(t.userId, t.questionId)
      .where(sql`${t.questionId} IS NOT NULL`),

    uniqueIndex("reposts_user_post_uq")
      .on(t.userId, t.postId)
      .where(sql`${t.postId} IS NOT NULL`),

    index("reposts_user_created_idx").on(
      t.userId,
      t.createdAt,
      t.id,
    ),

    index("reposts_question_idx").on(
      t.questionId,
      t.createdAt,
    ),

    index("reposts_post_idx").on(
      t.postId,
      t.createdAt,
    ),
  ],
).enableRLS();
