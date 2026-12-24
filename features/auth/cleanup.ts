import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

// Skip records in use and cap each run. Keep each login window for a day.
export async function cleanupAuthRecords() {
  return db.transaction(async (tx) => {
    const sessions = await tx.execute(sql`
      delete from public.sessions where token_hash in (
        select token_hash from public.sessions where expires_at <= now()
        order by expires_at limit 1000 for update skip locked
      ) and expires_at <= now()
    `);
    const attempts = await tx.execute(sql`
      delete from public.login_attempts where "key" in (
        select "key" from public.login_attempts
        where window_started_at < now() - interval '24 hours'
        order by window_started_at limit 1000 for update skip locked
      ) and window_started_at < now() - interval '24 hours'
    `);
    return { sessions: sessions.rowCount, attempts: attempts.rowCount };
  });
}
