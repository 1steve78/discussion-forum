import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema";

export type AppDatabase = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  postgresClient?: Sql;
  drizzleDb?: AppDatabase;
};

/**
 * Checks whether the Supabase PostgreSQL connection string is configured.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Returns a server-only Drizzle ORM client connected to Supabase PostgreSQL.
 * Uses `prepare: false` for compatibility with Supabase's PgBouncer transaction pooler.
 */
export function getDb(): AppDatabase {
  if (typeof window !== "undefined") {
    throw new Error("getDb must only be invoked on the server.");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Missing DATABASE_URL environment variable.");
  }

  if (!globalForDb.postgresClient) {
    globalForDb.postgresClient = postgres(connectionString, {
      prepare: false,
      max: 10,
    });
  }

  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = drizzle(globalForDb.postgresClient, { schema });
  }

  return globalForDb.drizzleDb;
}
