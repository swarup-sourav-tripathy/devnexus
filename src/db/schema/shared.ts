import { timestamp } from "drizzle-orm/pg-core";

// Call separately per table so Drizzle gets fresh column builders.
// updatedAt is set explicitly by writers (Next.js and Python) on updates.
export const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
