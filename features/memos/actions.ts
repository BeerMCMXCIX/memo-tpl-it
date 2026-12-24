"use server";

import { logFailure } from "@/lib/operations";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { memoDocuments } from "@/db/schema";
import { recordAudit } from "@/features/audit-logs/record";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, type Transaction } from "@/db";
import type { MemoDocument, PublicUser } from "@/db/schema";
import { currentTokenHash, sessionUser } from "@/features/auth/session";
import { canManageMemos, canPrintMemo } from "./permissions";
import { cleanupExpiredUploads } from "./image-cleanup";
import { memoFormSchema } from "./validation";
import { changeDocument, MemoError, saveDraft } from "./services/memo-service";

const reference = z.object({ id: z.uuid(), revision: z.int32().positive() });
const transition = z.discriminatedUnion("action", [
  reference.extend({ action: z.literal("issue") }),
  reference.extend({ action: z.literal("cancel"), reason: z.string().trim().min(1).max(1000) }),
  reference.extend({ action: z.literal("delete") }),
]);

type Result = { error: string } | { id: string; revision: number; documentNumber: string | null };
type Write = (tx: Transaction, actor: PublicUser) =>
  Promise<{ saved: MemoDocument; removedIds?: number[] }>;

async function mutate(event: string, write: Write): Promise<Result> {
  try {
    const hash = await currentTokenHash();
    if (!hash) return { error: "กรุณาเข้าสู่ระบบใหม่" };
    const result = await db.transaction(async (tx) => {
      const actor = await sessionUser(tx, hash);
      if (!actor || !canManageMemos(actor.role)) throw new MemoError("กรุณาเข้าสู่ระบบใหม่");
      const { saved, removedIds } = await write(tx, actor);
      return { saved, removedIds, actorId: actor.id };
    });
    const { saved, actorId, removedIds } = result;
    after(() => cleanupExpiredUploads(actorId, removedIds));
    for (const path of ["/memos", "/memos/drafts", "/memos/history", `/memos/${saved.id}`, `/memos/${saved.id}/print`])
      revalidatePath(path);
    revalidatePath("/dashboard");
    return { id: saved.id, revision: saved.revision, documentNumber: saved.documentNumber };
  } catch (error) {
    if (error instanceof MemoError) return { error: error.message };
    const requestId = logFailure(event, error);
    return { error: `ดำเนินการไม่สำเร็จ กรุณาตรวจรายการเอกสารก่อนลองใหม่ (อ้างอิง ${requestId})` };
  }
}

export async function saveMemo(input: unknown): Promise<Result> {
  const parsed = memoFormSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return mutate("memo.save", (tx, actor) => saveDraft(tx, actor, parsed.data));
}

export async function changeMemo(input: unknown): Promise<Result> {
  const parsed = transition.safeParse(input);
  if (!parsed.success) return { error: "กรุณาตรวจข้อมูลเอกสารและเหตุผลยกเลิก" };
  const result = await mutate(`memo.${parsed.data.action}`, async (tx, actor) => ({ saved: await changeDocument(tx, actor, parsed.data) }));
  if (parsed.data.action === "delete" && "id" in result) redirect("/memos");
  return result;
}

// Opening a preview is not a print request. Only the print button records this event.
export async function requestMemoPrint(input: unknown): Promise<{ error: string | null }> {
  const parsed = reference.safeParse(input);
  if (!parsed.success) return { error: "ข้อมูลเอกสารไม่ถูกต้อง" };
  const hash = await currentTokenHash();
  if (!hash) return { error: "กรุณาเข้าสู่ระบบใหม่" };
  try {
    return await db.transaction(async (tx) => {
      const actor = await sessionUser(tx, hash);
      if (!actor) return { error: "กรุณาเข้าสู่ระบบใหม่" };
      const [memo] = await tx.select({
        status: memoDocuments.status, deletedAt: memoDocuments.deletedAt,
        createdById: memoDocuments.createdById, revision: memoDocuments.revision,
      }).from(memoDocuments).where(eq(memoDocuments.id, parsed.data.id)).for("share");
      if (!memo || !canPrintMemo(actor, memo) || memo.revision !== parsed.data.revision)
        return { error: "เอกสารเปลี่ยนแปลงหรือไม่มีสิทธิ์พิมพ์ กรุณาเปิดเอกสารใหม่" };
      await recordAudit(tx, actor, {
        action: "MEMO_PRINT_REQUESTED", entityType: "MEMO", entityId: parsed.data.id,
        afterData: { revision: memo.revision, status: memo.status },
      });
      return { error: null };
    });
  } catch (error) {
    logFailure("memo.print", error);
    return { error: "ตรวจสอบเอกสารก่อนพิมพ์ไม่สำเร็จ กรุณาลองใหม่" };
  }
}
