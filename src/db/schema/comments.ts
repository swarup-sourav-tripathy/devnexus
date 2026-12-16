import { sql } from "drizzle-orm";

import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { profiles } from "./profiles";
import { questions } from "./questions";
import { answers } from "./answers";
import { posts } from "./posts";
import { timestamps } from "./shared";

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, {
        onDelete: "cascade",
      }),

    questionId: uuid("question_id").references(
      () => questions.id,
      { onDelete: "cascade" }
    ),

    answerId: uuid("answer_id").references(
      () => answers.id,
      { onDelete: "cascade" }
    ),

    postId: uuid("post_id").references(
      () => posts.id,
      { onDelete: "cascade" }
    ),

    parentCommentId: uuid("parent_comment_id"),

    content: text("content").notNull(),

    ...timestamps(),
  },

  (t) => [
    // A comment must belong to exactly one content target.
    check(
      "comments_one_target_ck",
      sql`num_nonnulls(
        ${t.questionId},
        ${t.answerId},
        ${t.postId}
      ) = 1`
    ),

    // A comment cannot reply to itself.
    check(
      "comments_no_self_parent_ck",
      sql`${t.parentCommentId} IS NULL
        OR ${t.parentCommentId} <> ${t.id}`
    ),

    check(
      "comments_content_ck",
      sql`char_length(${t.content}) BETWEEN 1 AND 2000`
    ),

    // Composite keys ensure replies belong to
    // the same question, answer or post as their parent.

    unique("comments_id_question_uq").on(
      t.id,
      t.questionId
    ),

    unique("comments_id_answer_uq").on(
      t.id,
      t.answerId
    ),

    unique("comments_id_post_uq").on(
      t.id,
      t.postId
    ),

    foreignKey({
      name: "comments_parent_question_fk",

      columns: [
        t.parentCommentId,
        t.questionId,
      ],

      foreignColumns: [
        t.id,
        t.questionId,
      ],
    }).onDelete("cascade"),

    foreignKey({
      name: "comments_parent_answer_fk",

      columns: [
        t.parentCommentId,
        t.answerId,
      ],

      foreignColumns: [
        t.id,
        t.answerId,
      ],
    }).onDelete("cascade"),

    foreignKey({
      name: "comments_parent_post_fk",

      columns: [
        t.parentCommentId,
        t.postId,
      ],

      foreignColumns: [
        t.id,
        t.postId,
      ],
    }).onDelete("cascade"),

    index("comments_question_idx").on(
      t.questionId,
      t.createdAt
    ),

    index("comments_answer_idx").on(
      t.answerId,
      t.createdAt
    ),

    index("comments_post_idx").on(
      t.postId,
      t.createdAt
    ),

    index("comments_author_idx").on(t.authorId),

    index("comments_parent_created_idx").on(
      t.parentCommentId,
      t.createdAt,
      t.id
    ),
  ]
).enableRLS();