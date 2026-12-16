import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is missing");

const globalDb = globalThis as typeof globalThis & {
  devnexusPostgres?: ReturnType<typeof postgres>;
};

// Small pool for portfolio use; transaction pooler does not support prepared
// statements. Keep DATABASE_URL private (never NEXT_PUBLIC_...).
const client =
  globalDb.devnexusPostgres ??
  postgres(databaseUrl, {
    prepare: false,
    max: 2,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: "require", // Supabase TLS; use local configuration if running PostgreSQL locally.
  });

if (process.env.NODE_ENV !== "production") globalDb.devnexusPostgres = client;

export const db = drizzle(client, { schema });
export type Database = typeof db;
