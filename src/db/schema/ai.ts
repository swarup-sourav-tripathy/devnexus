import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  integer,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import { files } from "./drive";
import { messageRole, runStatus } from "./enums";
import { timestamps } from "./shared";

export interface Citation {
  title: string;
  url: string;
  kind: "community" | "website" | "web" | "file";
}
export interface CodeArtifact {
  language: string;
  files: Record<string, string>;
  entryFile: string;
}

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // Use conversation id (UUID) as the LangGraph thread_id; no extra column.
    ...timestamps(),
  },
  (t) => [
    unique("conversations_id_owner_uq").on(t.id, t.userId),
    index("conversations_owner_updated_idx").on(t.userId, t.updatedAt, t.id),
    check(
      "conversations_title_ck",
      sql`char_length(${t.title}) BETWEEN 1 AND 160`,
    ),
  ],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id").notNull(),
    userId: uuid("user_id").notNull(),
    role: messageRole("role").notNull(),
    content: text("content").notNull(),
    citations: jsonb("citations").$type<Citation[]>().default([]).notNull(),
    artifact: jsonb("artifact").$type<CodeArtifact>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique("messages_id_owner_uq").on(t.id, t.userId),
    foreignKey({
      name: "messages_conversation_owner_fk",
      columns: [t.conversationId, t.userId],
      foreignColumns: [conversations.id, conversations.userId],
    }).onDelete("cascade"),
    index("messages_conversation_created_idx").on(
      t.conversationId,
      t.createdAt,
      t.id,
    ),
    check("messages_content_ck", sql`char_length(${t.content}) <= 100000`),
  ],
).enableRLS();

// Message can be linked to files or folders from the same user's private Drive.
// Deleting a private item removes its link; message text is retained separately.
export const messageAttachments = pgTable(
  "message_attachments",
  {
    messageId: uuid("message_id").notNull(),
    fileId: uuid("file_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.messageId, t.fileId] }),
    foreignKey({
      name: "message_attachments_message_owner_fk",
      columns: [t.messageId, t.userId],
      foreignColumns: [messages.id, messages.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "message_attachments_file_owner_fk",
      columns: [t.fileId, t.userId],
      foreignColumns: [files.id, files.userId],
    }).onDelete("cascade"),
    index("message_attachments_file_idx").on(t.fileId, t.userId),
  ],
).enableRLS();

export const playgrounds = pgTable(
  "playgrounds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    artifact: jsonb("artifact").$type<CodeArtifact>().notNull(),
    ...timestamps(),
  },
  (t) => [
    unique("playgrounds_id_owner_uq").on(t.id, t.userId),
    index("playgrounds_owner_updated_idx").on(t.userId, t.updatedAt),
    check(
      "playgrounds_title_ck",
      sql`char_length(${t.title}) BETWEEN 1 AND 160`,
    ),
  ],
).enableRLS();

// Optional remote execution history. Do not store provider secrets or raw
// environment variables. Browser previews need not create a run row.
export const sandboxRuns = pgTable(
  "sandbox_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    playgroundId: uuid("playground_id"),
    provider: text("provider").notNull(),
    providerRunId: text("provider_run_id"),
    status: runStatus("status").default("running").notNull(),
    stdout: text("stdout"),
    stderr: text("stderr"),
    exitCode: integer("exit_code"),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      name: "sandbox_runs_playground_owner_fk",
      columns: [t.playgroundId, t.userId],
      foreignColumns: [playgrounds.id, playgrounds.userId],
    }).onDelete("cascade"),
    index("sandbox_runs_owner_created_idx").on(t.userId, t.createdAt),
    index("sandbox_runs_playground_idx").on(t.playgroundId, t.userId),
  ],
).enableRLS();
