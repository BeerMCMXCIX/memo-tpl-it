import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { sessions, users, type UserRole } from "@/db/schema";
import type { Transaction } from "@/db";

export const publicFields = {
  id: users.id,
  username: users.username,
  fullName: users.fullName,
  role: users.role,
  isActive: users.isActive,
};

const cookieName = process.env.SESSION_COOKIE_NAME?.trim() || "memo_tp_session";
const hours = Number(process.env.SESSION_TTL_HOURS || "8");
const seconds =
  Number.isSafeInteger(hours) && hours > 0 && hours <= 24 * 365
    ? hours * 3600
    : 8 * 3600;

export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function currentTokenHash() {
  const token = (await cookies()).get(cookieName)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}

export async function sessionUser(
  reader: Pick<typeof db, "select">,
  hash: string,
) {
  const [user] = await reader
    .select(publicFields)
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hash),
        gt(sessions.expiresAt, sql`now()`),
        eq(users.isActive, true),
      ),
    )
    .limit(1);
  return user ?? null;
}

export async function getCurrentUser() {
  const hash = await currentTokenHash();
  return hash ? sessionUser(db, hash) : null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: readonly UserRole[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}

export async function createSession(
  tx: Transaction,
  userId: number,
  previous: string | null,
) {
  if (previous)
    await tx.delete(sessions).where(eq(sessions.tokenHash, previous));
  const token = randomBytes(32).toString("hex");
  await tx.insert(sessions).values({
    userId,
    tokenHash: digest(token),
    expiresAt: new Date(Date.now() + seconds * 1000),
  });
  return token;
}

export async function setSessionCookie(token: string | null) {
  (await cookies()).set(cookieName, token ?? "", {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: token ? seconds : 0,
  });
}
