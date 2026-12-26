import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { loginAttempts as attempts } from "@/db/schema";
import { digest } from "./session";

export async function allowAttempt(
  scope: "login" | "password",
  identifier: string,
) {
  const key = digest(`${scope}:${identifier}`);
  const expired = sql`${attempts.windowStartedAt} <= now() - interval '15 minutes'`;
  const [row] = await db
    .insert(attempts)
    .values({ key })
    .onConflictDoUpdate({
      target: attempts.key,
      set: {
        attempts: sql`CASE WHEN ${expired} THEN 1 ELSE least(${attempts.attempts} + 1, 6) END`,
        windowStartedAt: sql`CASE WHEN ${expired} THEN now() ELSE ${attempts.windowStartedAt} END`,
      },
    })
    .returning({ count: attempts.attempts });
  return row.count <= 5;
}
