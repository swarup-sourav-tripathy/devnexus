import { sql } from "drizzle-orm";

import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { RichTextDocument } from "@/lib/rich-text";

import { questions } from "./questions";
import { profiles } from "./profiles";
import { timestamps } from "./shared";

export const answers = pgTable(
  "answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, {
        onDelete: "cascade",
      }),

    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, {
        onDelete: "cascade",
      }),

    content: text("content").notNull(),
    contentDocument: jsonb("content_document")
      .$type<RichTextDocument>(),

    acceptedAt: timestamp("accepted_at", {
      withTimezone: true,
    }),

    ...timestamps(),
  },
  (t) => [
    unique("answers_id_author_uq").on(
      t.id,
      t.authorId
    ),

    index("answers_question_created_idx").on(
      t.questionId,
      t.createdAt
    ),

    index("answers_author_idx").on(t.authorId),

    index("answers_fts_idx").using(
      "gin",
      sql`to_tsvector('simple'::regconfig, ${t.content})`
    ),

    uniqueIndex("answers_one_accepted_per_question_uq")
      .on(t.questionId)
      .where(sql`${t.acceptedAt} IS NOT NULL`),

    check(
      "answers_content_ck",
      sql`char_length(${t.content}) BETWEEN 1 AND 20000`
    ),
    check(
      "answers_content_document_ck",
      sql`
        ${t.contentDocument} IS NULL
        OR (
          jsonb_typeof(${t.contentDocument}) = 'object'
          AND (${t.contentDocument}->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      `,
    ),
  ]
).enableRLS();
