import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import { questions } from "./questions";
import { posts } from "./posts";
import { timestamps } from "./shared";
import { answers } from "./answers";

// Explicitly public images only. Never put a private Drive signed URL here.
// If a user publishes a Drive image, create a distinct public ImageKit asset.
export const publicMedia = pgTable(
  "public_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    imagekitFileId: text("imagekit_file_id").notNull().unique(),
    storageKey: text("storage_key").notNull().unique(),
    url: text("url").notNull(),
    mimeType: text("mime_type").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    ...timestamps(),
  },
  (t) => [
    unique("public_media_id_owner_uq").on(t.id, t.userId),
    check(
      "public_media_bytes_ck",
      sql`${t.size} BETWEEN 1 AND 9007199254740991`,
    ),
    index("public_media_owner_idx").on(t.userId),
  ],
).enableRLS();

export const questionImages = pgTable(
  "question_images",
  {
    questionId: uuid("question_id").notNull(),
    mediaId: uuid("media_id").notNull(),
    userId: uuid("user_id").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.questionId, t.mediaId] }),
    foreignKey({
      name: "question_images_question_owner_fk",
      columns: [t.questionId, t.userId],
      foreignColumns: [questions.id, questions.authorId],
    }).onDelete("cascade"),
    foreignKey({
      name: "question_images_media_owner_fk",
      columns: [t.mediaId, t.userId],
      foreignColumns: [publicMedia.id, publicMedia.userId],
    }).onDelete("cascade"),
    unique("question_images_position_uq").on(t.questionId, t.position),
    check("question_images_position_ck", sql`${t.position} BETWEEN 0 AND 9`),
    index("question_images_media_idx").on(t.mediaId, t.userId),
  ],
).enableRLS();

export const postImages = pgTable(
  "post_images",
  {
    postId: uuid("post_id").notNull(),
    mediaId: uuid("media_id").notNull(),
    userId: uuid("user_id").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.mediaId] }),
    foreignKey({
      name: "post_images_post_owner_fk",
      columns: [t.postId, t.userId],
      foreignColumns: [posts.id, posts.authorId],
    }).onDelete("cascade"),
    foreignKey({
      name: "post_images_media_owner_fk",
      columns: [t.mediaId, t.userId],
      foreignColumns: [publicMedia.id, publicMedia.userId],
    }).onDelete("cascade"),
    unique("post_images_position_uq").on(t.postId, t.position),
    check("post_images_position_ck", sql`${t.position} BETWEEN 0 AND 9`),
    index("post_images_media_idx").on(t.mediaId, t.userId),
  ],
).enableRLS();

export const answerImages = pgTable(
  "answer_images",
  {
    answerId: uuid("answer_id").notNull(),

    mediaId: uuid("media_id").notNull(),

    userId: uuid("user_id").notNull(),

    position: integer("position").notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.answerId, t.mediaId],
    }),

    foreignKey({
      name: "answer_images_answer_owner_fk",

      columns: [
        t.answerId,
        t.userId,
      ],

      foreignColumns: [
        answers.id,
        answers.authorId,
      ],
    }).onDelete("cascade"),

    foreignKey({
      name: "answer_images_media_owner_fk",

      columns: [
        t.mediaId,
        t.userId,
      ],

      foreignColumns: [
        publicMedia.id,
        publicMedia.userId,
      ],
    }).onDelete("cascade"),

    unique("answer_images_position_uq").on(
      t.answerId,
      t.position
    ),

    check(
      "answer_images_position_ck",
      sql`${t.position} BETWEEN 0 AND 9`
    ),

    index("answer_images_media_idx").on(
      t.mediaId,
      t.userId
    ),
  ]
).enableRLS();