import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";
import { profiles } from "./profiles";
import { driveItemType, reservationStatus } from "./enums";
import { timestamps } from "./shared";

// One table models a private tree. Parent relationship includes owner ID,
// so linking a folder to another user's tree is rejected by PostgreSQL.
export const files = pgTable(
  "files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id"),
    name: text("name").notNull(),
    type: driveItemType("type").notNull(),
    mimeType: text("mime_type"),
    size: bigint("size", { mode: "number" }).default(0).notNull(),
    // Folders have no object. Private asset keys are NOT public download URLs.
    imagekitFileId: text("imagekit_file_id").unique(),
    storageKey: text("storage_key").unique(),
    contentHash: text("content_hash"),
    isStarred: boolean("is_starred").default(false).notNull(),
    trashedAt: timestamp("trashed_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    unique("files_id_owner_uq").on(t.id, t.userId),
    foreignKey({
      name: "files_parent_owner_fk",
      columns: [t.parentId, t.userId],
      foreignColumns: [t.id, t.userId],
    }).onDelete("cascade"),
    check("files_name_ck", sql`char_length(${t.name}) BETWEEN 1 AND 255`),
    check(
      "files_not_own_parent_ck",
      sql`${t.parentId} IS NULL OR ${t.parentId} <> ${t.id}`,
    ),
    check(
      "files_shape_ck",
      sql`(
    ${t.type} = 'folder' AND ${t.size} = 0 AND ${t.imagekitFileId} IS NULL AND ${t.storageKey} IS NULL AND ${t.mimeType} IS NULL
  ) OR (
    ${t.type} = 'file' AND ${t.size} BETWEEN 1 AND 9007199254740991 AND ${t.imagekitFileId} IS NOT NULL AND ${t.storageKey} IS NOT NULL
  )`,
    ),
    index("files_owner_parent_idx").on(t.userId, t.parentId, t.updatedAt),
    index("files_parent_owner_idx").on(t.parentId, t.userId),
    index("files_owner_star_idx").on(t.userId, t.isStarred),
    index("files_owner_trash_idx").on(t.userId, t.trashedAt),
    uniqueIndex("files_live_root_name_uq")
      .on(t.userId, sql`lower(${t.name})`)
      .where(sql`${t.parentId} IS NULL AND ${t.trashedAt} IS NULL`),
    uniqueIndex("files_live_child_name_uq")
      .on(t.userId, t.parentId, sql`lower(${t.name})`)
      .where(sql`${t.parentId} IS NOT NULL AND ${t.trashedAt} IS NULL`),
  ],
).enableRLS();

// Use a DB transaction to lock the profile, check total stored bytes plus live
// reservations, then reserve. Finalize atomically with metadata insertion.
export const uploadReservations = pgTable(
  "upload_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    bytes: bigint("bytes", { mode: "number" }).notNull(),
    status: reservationStatus("status").default("pending").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps(),
  },
  (t) => [
    check(
      "upload_reservations_bytes_ck",
      sql`${t.bytes} BETWEEN 1 AND 9007199254740991`,
    ),
    index("upload_reservations_owner_status_idx").on(
      t.userId,
      t.status,
      t.expiresAt,
    ),
  ],
).enableRLS();
