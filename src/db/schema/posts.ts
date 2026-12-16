import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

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

    category: postCategory("category")
      .default("discussion")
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
  ]
).enableRLS();

export const postTags = pgTable(
  "post_tags",
  {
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