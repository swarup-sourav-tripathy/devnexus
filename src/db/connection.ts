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

    // Connection pool capacity.
    max: process.env.NODE_ENV === "development" ? 4 : 2,

    // Avoid stacking multiple queries on one connection.
    max_pipeline: 1,

    // Connection lifecycle.
    idle_timeout: 20,
    connect_timeout: 10,

    // Bound connection waiting and query execution.
    queue_timeout: 10,
    query_timeout: 20,

    // Close unresponsive connections when cancellation fails.
    cancel_timeout: 5,

    ssl: "require",

    connection: {
      application_name: "devnexus",
    },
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