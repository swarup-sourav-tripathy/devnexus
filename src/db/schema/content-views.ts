import { sql } from "drizzle-orm";

import {
  check,
  index,
  pgTable,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { profiles } from "./profiles";
import { questions } from "./questions";
import { posts } from "./posts";

export const contentViews = pgTable(
  "content_views",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    viewerId: uuid("viewer_id")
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

    lastCountedAt: timestamp("last_counted_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique("content_views_question_viewer_uq")
      .on(t.questionId, t.viewerId),

    unique("content_views_post_viewer_uq")
      .on(t.postId, t.viewerId),

    index("content_views_viewer_idx")
      .on(t.viewerId),

    check(
      "content_views_target_ck",
      sql`
        num_nonnulls(
          ${t.questionId},
          ${t.postId}
        ) = 1
      `,
    ),
  ],
).enableRLS();
