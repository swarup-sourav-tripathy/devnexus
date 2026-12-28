import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import { questions } from "./questions";
import { answers } from "./answers";
import { posts } from "./posts";
import { comments } from "./comments";

export const questionVotes = pgTable(
  "question_votes",
  {
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    vote: smallint("vote").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.questionId, t.userId] }),
    check("question_votes_value_ck", sql`${t.vote} IN (-1, 1)`),
    index("question_votes_user_idx").on(t.userId),
  ],
).enableRLS();

export const answerVotes = pgTable(
  "answer_votes",
  {
    answerId: uuid("answer_id")
      .notNull()
      .references(() => answers.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    vote: smallint("vote").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.answerId, t.userId] }),
    check("answer_votes_value_ck", sql`${t.vote} IN (-1, 1)`),
    index("answer_votes_user_idx").on(t.userId),
  ],
).enableRLS();

export const postLikes = pgTable(
  "post_likes",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_likes_user_idx").on(t.userId),
  ],
).enableRLS();

export const commentVotes = pgTable(
  "comment_votes",
  {
    commentId: uuid("comment_id")
      .notNull()
      .references(() => comments.id, {
        onDelete: "cascade",
      }),

    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, {
        onDelete: "cascade",
      }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [
        t.commentId,
        t.userId,
      ],
    }),

    index("comment_votes_user_idx")
      .on(t.userId),
  ],
).enableRLS();

// A bookmarked target is either a post or a question, never both.
export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    questionId: uuid("question_id").references(() => questions.id, {
      onDelete: "cascade",
    }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "bookmarks_one_target_ck",
      sql`num_nonnulls(${t.questionId}, ${t.postId}) = 1`,
    ),
    uniqueIndex("bookmarks_question_uq")
      .on(t.userId, t.questionId)
      .where(sql`${t.questionId} IS NOT NULL`),
    uniqueIndex("bookmarks_post_uq")
      .on(t.userId, t.postId)
      .where(sql`${t.postId} IS NOT NULL`),
    index("bookmarks_user_created_idx").on(t.userId, t.createdAt),
    index("bookmarks_question_idx").on(t.questionId),
    index("bookmarks_post_idx").on(t.postId),
  ],
).enableRLS();

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    followingId: uuid("following_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    check("follows_no_self_ck", sql`${t.followerId} <> ${t.followingId}`),
    index("follows_following_idx").on(t.followingId),
  ],
).enableRLS();
