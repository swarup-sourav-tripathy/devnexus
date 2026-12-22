import process from "node:process";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing");
}

const globalDb = globalThis as typeof globalThis & {
  devnexusPostgres?: ReturnType<typeof postgres>;
};

const client =
  globalDb.devnexusPostgres ??
  postgres(databaseUrl, {
    prepare: false,
    max: 2,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: "require",
  });

if (process.env.NODE_ENV !== "production") {
  globalDb.devnexusPostgres = client;
}

export const db = drizzle(client, { schema });

export type Database = typeof db;

export async function closeDatabase() {
  await client.end({
    timeout: 5,
  });
}