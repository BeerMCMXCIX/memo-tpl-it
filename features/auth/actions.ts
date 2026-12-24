"use server";

import { logFailure } from "@/lib/operations";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { recordAudit } from "@/features/audit-logs/record";
import { verifyPassword } from "./password.mjs";
import { allowAttempt } from "./rate-limit";
import { createSession, currentTokenHash, publicFields, sessionUser, setSessionCookie } from "./session";
import { loginSchema } from "./validation";

export async function login(input: unknown): Promise<{ success: true } | { error: string }> {
  const parsed = loginSchema.safeParse(input);
  const denied = { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง หรือบัญชีไม่พร้อมใช้งาน" };
  if (!parsed.success) return denied;
  const { username, password } = parsed.data;
  try {
    if (!await allowAttempt("login", username))
      return { error: "เข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาที" };

    const [account] = await db.select({ ...publicFields, passwordHash: users.passwordHash })
      .from(users).where(eq(users.username, username)).limit(1);
    const valid = await verifyPassword(password, account?.passwordHash);
    if (!account || !valid || !account.isActive) {
      if (account) await recordAudit(db, account, {
        action: "USER_LOGIN_FAILED", entityType: "USER", entityId: String(account.id),
      });
      return denied;
    }

    const previous = await currentTokenHash();
    const token = await db.transaction(async (tx) => {
      // Recheck after scrypt in case the account changed during verification.
      const [fresh] = await tx.select().from(users).where(eq(users.id, account.id)).for("update");
      if (!fresh?.isActive || fresh.passwordHash !== account.passwordHash || fresh.username !== username)
        return null;
      const value = await createSession(tx, fresh.id, previous);
      await recordAudit(tx, fresh, {
        action: "USER_LOGIN", entityType: "USER", entityId: String(fresh.id),
      });
      return value;
    });
    if (!token) return denied;
    await setSessionCookie(token);
    return { success: true };
  } catch (error) {
    logFailure("auth.login", error);
    return { error: "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}

export async function logout() {
  const hash = await currentTokenHash();
  if (hash) {
    const actor = await sessionUser(db, hash);
    await db.delete(sessions).where(eq(sessions.tokenHash, hash));
    if (actor) {
      try {
        await recordAudit(db, actor, {
          action: "USER_LOGOUT", entityType: "USER", entityId: String(actor.id),
        });
      } catch (error) {
        logFailure("auth.logout.audit", error);
      }
    }
  }
  await setSessionCookie(null);
  redirect("/login");
}
