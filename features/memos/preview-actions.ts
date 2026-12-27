"use server";

import { and, inArray } from "drizzle-orm";
import { db } from "@/db";
import { memoImages } from "@/db/schema";
import { getMemo } from "./queries";
import { getCurrentUser } from "@/features/auth/session";
import { accessibleMemoImages } from "./image-access";
import { canCreateMemo, canEditMemo } from "./permissions";
import type { MemoFormData } from "./types";
import { imageSources, memoFormSchema } from "./validation";

const previewSchema = memoFormSchema.pick({
  subject: true,
  recipient: true,
  content: true,
  signatures: true,
});

type DraftPreview = Pick<
  MemoFormData,
  "subject" | "recipient" | "content" | "signatures"
> & {
  preparedByName: string;
  documentNumber: null;
  issuedAt: null;
};

export async function prepareDraftPreview(
  input: unknown,
  draftId?: string,
): Promise<{ error: string } | { memo: DraftPreview }> {
  const actor = await getCurrentUser();
  if (!actor || !canCreateMemo(actor.role))
    return { error: "ไม่มีสิทธิ์ หรือเซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่" };

  let preparedByName = actor.fullName;
  if (draftId) {
    const { memo } = await getMemo(draftId);
    if (!canEditMemo(actor, memo)) return { error: "ไม่สามารถแก้ไขเอกสารนี้ได้" };
    preparedByName = memo.preparedByName;
  }
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const ids = [
    ...new Set(
      imageSources(parsed.data.content).map((url) =>
        Number(url.split("/").pop()),
      ),
    ),
  ];
  const imageError = {
    error: "มีรูปที่ไม่พบหรือไม่มีสิทธิ์เข้าถึง กรุณาแทรกรูปใหม่",
  };
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2147483647))
    return imageError;
  if (ids.length) {
    const images = await db
      .select({ id: memoImages.id })
      .from(memoImages)
      .where(and(inArray(memoImages.id, ids), accessibleMemoImages(actor)));
    if (images.length !== ids.length) return imageError;
  }
  return {
    memo: {
      ...parsed.data,
      preparedByName,
      documentNumber: null,
      issuedAt: null,
    },
  };
}
