import { and, eq } from "drizzle-orm";
import { logFailure } from "@/lib/operations";
import { randomUUID } from "node:crypto";
import { cleanupExpiredUploads } from "@/features/memos/image-cleanup";
import { after } from "next/server";
import { db } from "@/db";
import { memoImages } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/session";
import { canManageMemos } from "@/features/memos/permissions";
import {
  MEMO_IMAGE_LIMIT,
  MemoImageError,
  uploadMemoImage,
  validateMemoImage,
} from "@/features/memos/image-storage";

// Bound the actual stream, including requests without Content-Length.
async function readUpload(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data;") || !request.body) {
    throw new MemoImageError("รูปแบบคำขอไม่ถูกต้อง");
  }
  const limit = MEMO_IMAGE_LIMIT + 64 * 1024;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new MemoImageError("รูปต้องมีขนาดไม่เกิน 4 MB", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return await new Response(body, {
      headers: { "Content-Type": contentType },
    }).formData();
  } catch {
    throw new MemoImageError("อ่านไฟล์อัปโหลดไม่สำเร็จ");
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return Response.json(
        { message: "ต้นทางคำขอไม่ถูกต้อง" },
        { status: 403 },
      );
    }
    const actor = await getCurrentUser();
    if (!actor || !canManageMemos(actor.role)) {
      return Response.json(
        { message: "ไม่มีสิทธิ์ หรือ session หมดอายุ" },
        { status: 403 },
      );
    }
    const form = await readUpload(request);
    const file = form.get("file");
    if (!(file instanceof File) || form.getAll("file").length !== 1) {
      throw new MemoImageError("กรุณาเลือกหนึ่งรูป");
    }
    const extension = await validateMemoImage(file);
    const path = `memos/${randomUUID()}.${extension}`;
    // Reserve a private staging record so a crash or ambiguous upload can be reconciled.
    const stagingKey = "uploading/" + path;
    const [image] = await db.insert(memoImages).values({
      fileKey: stagingKey,
      mimeType: file.type,
      fileSize: file.size,
      uploadedById: actor.id,
    }).returning({ id: memoImages.id });

    await uploadMemoImage(path, file);
    const [published] = await db.update(memoImages).set({ fileKey: path })
      .where(and(eq(memoImages.id, image.id), eq(memoImages.fileKey, stagingKey)))
      .returning({ id: memoImages.id });
    if (!published) throw new MemoImageError("บันทึกรูปไม่สำเร็จ กรุณาลองใหม่", 500);
    after(() => cleanupExpiredUploads(actor.id));
    return Response.json(
      { url: `/api/memos/images/${published.id}` },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const status = error instanceof MemoImageError ? error.status : 500;
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (status >= 500) headers.set("X-Request-Id", logFailure("image.upload", error));
    return Response.json(
      { message: error instanceof MemoImageError ? error.message : "อัปโหลดไม่สำเร็จ กรุณาลองใหม่" },
      { status, headers },
    );
  }
}
