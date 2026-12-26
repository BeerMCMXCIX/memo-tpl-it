"use server";

import { logFailure } from "@/lib/operations";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { memoSigners } from "@/db/schema";
import { canManageMemoSigners } from "./permissions";
import { recordAudit } from "@/features/audit-logs/record";
import { getCurrentUser } from "@/features/auth/session";
import { isUniqueViolation } from "@/lib/pg-errors";
import { signerDetailsSchema } from "./validation";

const existingSigner = z.object({
  id: z.int32().positive(),
  revision: z.int32().positive(),
});

const signerChange = z.discriminatedUnion("action", [
  signerDetailsSchema.extend({ action: z.literal("create") }),
  existingSigner.extend({
    action: z.literal("edit"),
    ...signerDetailsSchema.shape,
  }),
  existingSigner.extend({ action: z.literal("delete") }),
]);

export async function changeMemoSigner(input: z.input<typeof signerChange>) {
  const actor = await getCurrentUser();
  if (!actor || !canManageMemoSigners(actor.role))
    return { error: "ไม่มีสิทธิ์ หรือ session หมดอายุ" };
  const parsed = signerChange.safeParse(input);
  if (!parsed.success) return { error: "กรุณาตรวจสอบชื่อและตำแหน่ง" };

  const change = parsed.data;
  try {
    const saved = await db.transaction(async (tx) => {
      const result =
        change.action === "create"
          ? await tx
              .insert(memoSigners)
              .values({
                name: change.name,
                position: change.position,
                createdById: actor.id,
              })
              .returning()
          : await tx
              .update(memoSigners)
              .set({
                ...(change.action === "delete"
                  ? { isActive: false }
                  : { name: change.name, position: change.position }),
                revision: change.revision + 1,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(memoSigners.id, change.id),
                  eq(memoSigners.isActive, true),
                  eq(memoSigners.revision, change.revision),
                ),
              )
              .returning();
      const [row] = result;
      if (!row) return false;
      const actions = {
        create: "SIGNER_CREATED",
        edit: "SIGNER_UPDATED",
        delete: "SIGNER_DISABLED",
      };
      await recordAudit(tx, actor, {
        entityType: "MEMO_SIGNER",
        entityId: String(row.id),
        action: actions[change.action],
        afterData: {
          name: row.name,
          position: row.position,
          isActive: row.isActive,
        },
      });
      return true;
    });
    refresh();
    return {
      error: saved ? null : "รายชื่อนี้มีการเปลี่ยนแปลง กรุณาเลือกใหม่",
    };
  } catch (error) {
    if (!isUniqueViolation(error)) logFailure("memo.signer", error);
    return {
      error: isUniqueViolation(error)
        ? "มีชื่อและตำแหน่งนี้แล้ว"
        : "บันทึกรายชื่อไม่สำเร็จ กรุณาลองใหม่",
    };
  }
}
