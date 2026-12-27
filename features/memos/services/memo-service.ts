import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import type { Transaction } from "@/db";
import {
  memoDocuments as documents,
  memoImages,
  memoDocumentImages as links,
  type MemoDocument,
  type PublicUser,
} from "@/db/schema";
import { recordAudit } from "@/features/audit-logs/record";
import { accessibleMemoImages } from "../image-access";
import {
  canCancelMemo,
  canCreateMemo,
  canDeleteMemo,
  canEditMemo,
  canIssueMemo,
} from "../permissions";
import { hasMemoBody, imageSources } from "../validation";
import type { MemoFormData } from "../types";
import { allocateMemoNumber } from "./memo-number";

export class MemoError extends Error {}

const conflict = "เอกสารเปลี่ยนแปลงแล้ว กรุณาเปิดใหม่เพื่อตรวจสอบก่อนดำเนินการ";
const denied = "ไม่มีสิทธิ์ดำเนินการหรือสถานะเอกสารไม่ถูกต้อง";

async function lockDocument(tx: Transaction, id: string) {
  const [row] = await tx
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .for("update");
  if (!row || row.deletedAt) throw new MemoError("ไม่พบเอกสารนี้");
  return row;
}

function summary(row: MemoDocument) {
  return {
    status: row.status,
    revision: row.revision,
    subject: row.subject,
    recipient: row.recipient,
    documentNumber: row.documentNumber,
    signerCount: row.signatures.length,
    deleted: Boolean(row.deletedAt),
  };
}

export async function saveDocument(
  tx: Transaction,
  actor: PublicUser,
  input: MemoFormData,
) {
  const { id, revision, subject, recipient, content, signatures } = input;
  if (!canCreateMemo(actor.role)) throw new MemoError(denied);
  const before = revision ? await lockDocument(tx, id) : null;
  if (before && !canEditMemo(actor, before)) throw new MemoError(denied);
  if (before && before.revision !== revision) throw new MemoError(conflict);
  const correcting = before?.status === "ISSUED";
  if (correcting && !hasMemoBody(content))
    throw new MemoError("เอกสารที่ออกเลขแล้วต้องมีเนื้อหา");

  const ids = [
    ...new Set(
      imageSources(content).map((url) => Number(url.split("/").pop())),
    ),
  ];
  if (ids.length) {
    if (
      ids.some(
        (value) =>
          !Number.isSafeInteger(value) || value <= 0 || value > 2147483647,
      )
    )
      throw new MemoError("รหัสรูปภาพไม่ถูกต้อง");
    const allowed = await tx
      .select({ id: memoImages.id })
      .from(memoImages)
      .where(and(inArray(memoImages.id, ids), accessibleMemoImages(actor)))
      .orderBy(memoImages.id)
      .for("share");
    if (allowed.length !== ids.length)
      throw new MemoError("ไม่พบรูปหรือไม่มีสิทธิ์เข้าถึง กรุณาแทรกรูปใหม่");
  }

  const fields = {
    subject,
    recipient,
    content,
    signatures,
    updatedById: actor.id,
  };
  const [saved] = before
    ? await tx
        .update(documents)
        .set({ ...fields, revision: revision + 1, updatedAt: new Date() })
        .where(eq(documents.id, id))
        .returning()
    : await tx
        .insert(documents)
        .values({
          ...fields,
          id,
          preparedByName: actor.fullName,
          createdById: actor.id,
        })
        .onConflictDoNothing({ target: documents.id })
        .returning();
  if (!saved)
    throw new MemoError("ร่างนี้ถูกบันทึกไปแล้ว กรุณาเปิดจากรายการฉบับร่าง");

  const removed = before
    ? await tx
        .delete(links)
        .where(eq(links.memoId, id))
        .returning({ id: links.imageId })
    : [];
  if (ids.length)
    await tx
      .insert(links)
      .values(ids.map((imageId) => ({ memoId: id, imageId })));
  await recordAudit(tx, actor, {
    action: correcting ? "MEMO_CORRECTED" : before ? "MEMO_UPDATED" : "MEMO_CREATED",
    entityType: "MEMO",
    entityId: id,
    beforeData: before ? summary(before) : null,
    afterData: summary(saved),
  });
  return {
    saved,
    removedIds: removed
      .map((item) => item.id)
      .filter((value) => !ids.includes(value)),
  };
}

type Change = { id: string; revision: number } & (
  | { action: "issue" | "delete" }
  | { action: "cancel"; reason: string }
);

export async function changeDocument(
  tx: Transaction,
  actor: PublicUser,
  change: Change,
) {
  const before = await lockDocument(tx, change.id);
  const { action } = change;
  if (
    action === "issue" &&
    before.status === "ISSUED" &&
    (actor.role === "ADMIN" || actor.id === before.createdById)
  )
    return before;
  if (before.revision !== change.revision) throw new MemoError(conflict);

  let patch: Partial<typeof documents.$inferInsert>;
  if (action === "issue") {
    if (!canIssueMemo(actor, before)) throw new MemoError(denied);
    if (!hasMemoBody(before.content))
      throw new MemoError("กรุณาเพิ่มเนื้อหาก่อนออกเอกสาร");
    const number = await allocateMemoNumber(tx);
    patch = {
      ...number,
      status: "ISSUED",
      issuedById: actor.id,
      updatedAt: number.issuedAt,
    };
  } else if (change.action === "cancel") {
    if (!canCancelMemo(actor, before)) throw new MemoError(denied);
    const now = new Date();
    patch = {
      status: "CANCELLED",
      cancelledAt: now,
      updatedAt: now,
      cancelledById: actor.id,
      cancellationReason: change.reason,
    };
  } else {
    if (!canDeleteMemo(actor, before)) throw new MemoError(denied);
    const now = new Date();
    patch = { deletedAt: now, deletedById: actor.id, updatedAt: now };
  }
  const [saved] = await tx
    .update(documents)
    .set({
      ...patch,
      updatedById: actor.id,
      revision: before.revision + 1,
    })
    .where(eq(documents.id, before.id))
    .returning();
  const events = {
    issue: "MEMO_ISSUED",
    cancel: "MEMO_CANCELLED",
    delete: "MEMO_DELETED",
  };
  await recordAudit(tx, actor, {
    action: events[action],
    entityType: "MEMO",
    entityId: before.id,
    beforeData: summary(before),
    afterData: summary(saved),
    reason: change.action === "cancel" ? change.reason : null,
  });
  return saved;
}
