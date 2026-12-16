import { sql } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { check, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { timestamps } from "./shared";

// Supabase owns auth.users (email/password/session/verification). Never
// export authUsers through the migration-facing schema.
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    avatarUrl: text("avatar_url"),
    linkedinUrl: text("linkedin_url"),
    websiteUrl: text("website_url"),
    twitterUrl: text("twitter_url"),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("profiles_username_lower_uq").on(sql`lower(${t.username})`),
    check("profiles_username_ck", sql`${t.username} ~ '^[A-Za-z0-9_]{3,30}$'`),
    check(
      "profiles_display_name_ck",
      sql`char_length(${t.displayName}) BETWEEN 1 AND 80`,
    ),
    check(
      "profiles_bio_ck",
      sql`${t.bio} IS NULL OR char_length(${t.bio}) <= 500`,
    ),
  ],
).enableRLS();
