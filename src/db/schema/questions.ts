import { sql } from "drizzle-orm";
import {
  check,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { RichTextDocument } from "@/lib/rich-text";
import { profiles } from "./profiles";
import { tags } from "./tags";
import { timestamps } from "./shared";

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    descriptionDocument: jsonb("description_document")
      .$type<RichTextDocument>(),
    views: integer("views").default(0).notNull(),
    ...timestamps(),
  },
  (t) => [
    unique("questions_id_author_uq").on(t.id, t.authorId),
    index("questions_author_created_idx").on(t.authorId, t.createdAt),
    index("questions_created_idx").on(t.createdAt, t.id),
    // Full-text index: query with the same expression for exact index matching.
    index("questions_fts_idx").using(
      "gin",
      sql`to_tsvector('simple'::regconfig, ${t.title} || ' ' || ${t.description})`,
    ),
    check("questions_title_ck", sql`char_length(${t.title}) BETWEEN 5 AND 160`),
    check(
      "questions_description_ck",
      sql`char_length(${t.description}) BETWEEN 1 AND 20000`,
    ),
    check(
      "questions_description_document_ck",
      sql`
        ${t.descriptionDocument} IS NULL
        OR (
          jsonb_typeof(${t.descriptionDocument}) = 'object'
          AND (${t.descriptionDocument}->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      `,
    ),
    check("questions_views_ck", sql`${t.views} >= 0`),
  ],
).enableRLS();

export const questionTags = pgTable(
  "question_tags",
  {
    manual: boolean("manual")
      .default(true)
      .notNull(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.questionId, t.tagId] }),
    index("question_tags_tag_idx").on(t.tagId),
  ],
).enableRLS();
