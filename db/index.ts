import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { logFailure } from "@/lib/operations";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error("Missing DATABASE_URL for memo-tp");

const runtime = globalThis as typeof globalThis & { memoTpPool?: Pool };
function createPool() {
  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Some poolers reject PostgreSQL startup parameters. Use role defaults there.
    ...(process.env.MEMO_PG_STARTUP_TIMEOUTS === "true"
      ? { statement_timeout: 30_000, lock_timeout: 5_000 }
      : {}),
  });
  pool.on("error", (error) => {
    logFailure("database.pool", error);
  });
  return pool;
}

const pool = runtime.memoTpPool ?? createPool();

if (process.env.NODE_ENV !== "production") runtime.memoTpPool = pool;

export const db = drizzle(pool, { schema });
export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
