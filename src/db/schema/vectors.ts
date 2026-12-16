import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { questions } from "./questions";
import { answers } from "./answers";
import { posts } from "./posts";
import { files } from "./drive";
import { timestamps } from "./shared";

// Configure document and query embeddings to the SAME model, task setup and
// 768 dimensions. Do not mix models in a similarity search. Change and migrate
// before first ingestion if choosing a model with a different output size.
export const EMBEDDING_DIMENSIONS = 768;
const chunkColumns = () => ({
  id: uuid("id").defaultRandom().primaryKey(),
  chunkIndex: integer("chunk_index").notNull(),
  content: text("content").notNull(),
  contentHash: text("content_hash").notNull(),
  embeddingModel: text("embedding_model").notNull(),
  embedding: vector("embedding", {
    dimensions: EMBEDDING_DIMENSIONS,
  }).notNull(),
  ...timestamps(),
});

// Indexed only from public community sources.
export const communityEmbeddings = pgTable(
  "community_embeddings",
  {
    ...chunkColumns(),
    questionId: uuid("question_id").references(() => questions.id, {
      onDelete: "cascade",
    }),
    answerId: uuid("answer_id").references(() => answers.id, {
      onDelete: "cascade",
    }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
  },
  (t) => [
    check(
      "community_embeddings_one_target_ck",
      sql`num_nonnulls(${t.questionId}, ${t.answerId}, ${t.postId}) = 1`,
    ),
    check("community_embeddings_chunk_ck", sql`${t.chunkIndex} >= 0`),
    uniqueIndex("community_embeddings_question_chunk_uq")
      .on(t.questionId, t.embeddingModel, t.chunkIndex)
      .where(sql`${t.questionId} IS NOT NULL`),
    uniqueIndex("community_embeddings_answer_chunk_uq")
      .on(t.answerId, t.embeddingModel, t.chunkIndex)
      .where(sql`${t.answerId} IS NOT NULL`),
    uniqueIndex("community_embeddings_post_chunk_uq")
      .on(t.postId, t.embeddingModel, t.chunkIndex)
      .where(sql`${t.postId} IS NOT NULL`),
    index("community_embeddings_model_idx").on(t.embeddingModel),
  ],
).enableRLS();

// Website RAG for the floating support bot in both subscription tiers.
export const websiteDocuments = pgTable("website_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  url: text("url").notNull().unique(),
  title: text("title").notNull(),
  contentHash: text("content_hash").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  ...timestamps(),
}).enableRLS();

export const websiteEmbeddings = pgTable(
  "website_embeddings",
  {
    ...chunkColumns(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => websiteDocuments.id, { onDelete: "cascade" }),
  },
  (t) => [
    unique("website_embeddings_doc_chunk_uq").on(
      t.documentId,
      t.embeddingModel,
      t.chunkIndex,
    ),
    check("website_embeddings_chunk_ck", sql`${t.chunkIndex} >= 0`),
    index("website_embeddings_model_idx").on(t.embeddingModel),
  ],
).enableRLS();

// Private RAG: ownership is tied to file metadata using a composite FK.
// Always filter by verified owner AND current accessible file/folder scope;
// do not search all private file embeddings and filter results afterward.
export const privateFileEmbeddings = pgTable(
  "private_file_embeddings",
  {
    ...chunkColumns(),
    fileId: uuid("file_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (t) => [
    foreignKey({
      name: "private_file_embeddings_file_owner_fk",
      columns: [t.fileId, t.userId],
      foreignColumns: [files.id, files.userId],
    }).onDelete("cascade"),
    unique("private_file_embeddings_chunk_uq").on(
      t.fileId,
      t.embeddingModel,
      t.chunkIndex,
    ),
    check("private_file_embeddings_chunk_ck", sql`${t.chunkIndex} >= 0`),
    index("private_file_embeddings_owner_model_idx").on(
      t.userId,
      t.embeddingModel,
    ),
  ],
).enableRLS();
