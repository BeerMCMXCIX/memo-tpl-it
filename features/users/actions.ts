"use server";

import { logFailure } from "@/lib/operations";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, type Transaction } from "@/db";
import { sessions, users, type PublicUser } from "@/db/schema";
import { recordAudit } from "@/features/audit-logs/record";
import { hashPassword, verifyPassword } from "@/features/auth/password.mjs";
import { allowAttempt } from "@/features/auth/rate-limit";
import {
  currentTokenHash,
  publicFields,
  sessionUser,
  setSessionCookie,
} from "@/features/auth/session";
import { canChangePassword, canManageUsers } from "./permissions";
import { passwordSchema, userSchema } from "./validation";

type Result = { success: true; signedOut?: boolean } | { error: string };
const denied = {
  error: "ไม่มีสิทธิ์ดำเนินการหรือเซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่",
};

async function lockActor(tx: Transaction, hash: string) {
  // Serialize account changes, including two admins editing each other.
  await tx.execute(sql`select pg_advisory_xact_lock(73192403)`);
  return sessionUser(tx, hash);
}

function snapshot(user: PublicUser) {
  const { username, fullName, role, isActive } = user;
  return { username, fullName, role, isActive };
}

export async function saveUser(input: unknown): Promise<Result> {
  const parsed = userSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { password, id, ...fields } = parsed.data;
  try {
    const hash = await currentTokenHash();
    const current = hash && (await sessionUser(db, hash));
    if (!hash || !current || !canManageUsers(current.role)) return denied;
    const passwordHash = id === null ? await hashPassword(password) : null;
    const result = await db.transaction(async (tx): Promise<Result> => {
      const actor = await lockActor(tx, hash);
      if (!actor || !canManageUsers(actor.role)) return denied;
      if (id === null && passwordHash) {
        const [created] = await tx
          .insert(users)
          .values({ ...fields, passwordHash })
          .returning(publicFields);
        await recordAudit(tx, actor, {
          action: "USER_CREATED",
          entityType: "USER",
          entityId: String(created.id),
          afterData: snapshot(created),
        });
        return { success: true };
      }
      if (id === null) return denied;
      if (id === actor.id && (!fields.isActive || fields.role !== "ADMIN"))
        return { error: "ไม่สามารถปิดบัญชีหรือลดสิทธิ์ของตัวเองได้" };
      const [before] = await tx
        .select(publicFields)
        .from(users)
        .where(eq(users.id, id))
        .for("update");
      if (!before) return { error: "ไม่พบบัญชีผู้ใช้" };
      const [updated] = await tx
        .update(users)
        .set({ ...fields, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning(publicFields);
      if (!updated.isActive || before.role !== updated.role)
        await tx.delete(sessions).where(eq(sessions.userId, id));
      await recordAudit(tx, actor, {
        action:
          before.isActive && !updated.isActive
            ? "USER_DISABLED"
            : "USER_UPDATED",
        entityType: "USER",
        entityId: String(id),
        beforeData: snapshot(before),
        afterData: snapshot(updated),
      });
      return { success: true };
    });
    if ("success" in result) revalidatePath("/", "layout");
    return result;
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505"
    )
      return { error: "ชื่อผู้ใช้นี้มีอยู่แล้ว" };
    logFailure("users.save", error);
    return { error: "บันทึกบัญชีไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}

export async function changePassword(input: unknown): Promise<Result> {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { targetId, currentPassword, newPassword } = parsed.data;
  try {
    const hash = await currentTokenHash();
    const current = hash && (await sessionUser(db, hash));
    if (!hash || !current || !canChangePassword(current, targetId))
      return denied;
    if (!(await allowAttempt("password", String(current.id))))
      return { error: "ยืนยันรหัสผ่านหลายครั้งเกินไป กรุณารอ 15 นาที" };
    const [account] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, current.id));
    if (
      !account ||
      !(await verifyPassword(currentPassword, account.passwordHash))
    )
      return { error: "รหัสผ่านปัจจุบันของคุณไม่ถูกต้อง" };
    if (currentPassword === newPassword)
      return { error: "กรุณาตั้งรหัสผ่านที่ต่างจากรหัสผ่านปัจจุบันของคุณ" };
    const passwordHash = await hashPassword(newPassword);
    const result = await db.transaction(async (tx): Promise<Result> => {
      const actor = await lockActor(tx, hash);
      if (
        !actor ||
        actor.id !== current.id ||
        !canChangePassword(actor, targetId)
      )
        return denied;
      const [target] = await tx
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, targetId))
        .returning({ id: users.id });
      if (!target) return { error: "ไม่พบบัญชีผู้ใช้" };
      await tx.delete(sessions).where(eq(sessions.userId, targetId));
      const self = actor.id === targetId;
      await recordAudit(tx, actor, {
        action: self ? "PASSWORD_CHANGED" : "PASSWORD_RESET",
        entityType: "USER",
        entityId: String(targetId),
      });
      return { success: true, signedOut: self };
    });
    if ("success" in result && result.signedOut) await setSessionCookie(null);
    return result;
  } catch (error) {
    logFailure("users.password", error);
    return { error: "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}
