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
import { postCategory } from "./enums";

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, {
        onDelete: "cascade",
      }),

    title: text("title").notNull(),

    content: text("content").notNull(),
    contentDocument: jsonb("content_document")
      .$type<RichTextDocument>(),

    category: postCategory("category")
      .default("discussion")
      .notNull(),

    views: integer("views")
      .default(0)
      .notNull(),

    ...timestamps(),
  },
  (t) => [
    unique("posts_id_author_uq").on(t.id, t.authorId),

    index("posts_author_created_idx").on(
      t.authorId,
      t.createdAt
    ),

    index("posts_created_idx").on(
      t.createdAt,
      t.id
    ),

    index("posts_category_created_idx").on(
      t.category,
      t.createdAt,
      t.id
    ),

    index("posts_fts_idx").using(
      "gin",
      sql`to_tsvector(
        'simple'::regconfig,
        ${t.title} || ' ' || ${t.content}
      )`
    ),

    check(
      "posts_title_ck",
      sql`char_length(${t.title}) BETWEEN 1 AND 160`
    ),

    check(
      "posts_content_ck",
      sql`char_length(${t.content}) BETWEEN 1 AND 20000`
    ),
    check(
      "posts_content_document_ck",
      sql`
        ${t.contentDocument} IS NULL
        OR (
          jsonb_typeof(${t.contentDocument}) = 'object'
          AND (${t.contentDocument}->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      `,
    ),
    check(
      "posts_views_ck",
      sql`${t.views} >= 0`,
    ),
  ]
).enableRLS();

export const postTags = pgTable(
  "post_tags",
  {
    manual: boolean("manual")
      .default(true)
      .notNull(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, {
        onDelete: "cascade",
      }),

    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, {
        onDelete: "cascade",
      }),
  },
  (t) => [
    primaryKey({
      columns: [t.postId, t.tagId],
    }),

    index("post_tags_tag_idx").on(t.tagId),
  ]
).enableRLS();
