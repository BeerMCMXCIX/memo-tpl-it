import { logFailure } from "@/lib/operations";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { memoImages } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/session";
import { canManageMemos } from "@/features/memos/permissions";
import { accessibleMemoImages } from "@/features/memos/image-access";
import {
  downloadMemoImage,
  MemoImageError,
} from "@/features/memos/image-storage";

const headers = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await getCurrentUser();
    if (!actor || !canManageMemos(actor.role))
      return new Response(null, { status: 403, headers });
    const { id } = await params;
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)
      return new Response(null, { status: 404, headers });
    const [image] = await db
      .select({ fileKey: memoImages.fileKey })
      .from(memoImages)
      .where(and(eq(memoImages.id, Number(id)), accessibleMemoImages(actor)))
      .limit(1);
    if (!image) return new Response(null, { status: 404, headers });
    const response = await downloadMemoImage(image.fileKey);
    const type = image.fileKey.endsWith(".png")
      ? "image/png"
      : image.fileKey.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
    return new Response(response.body, {
      headers: { ...headers, "Content-Type": type },
    });
  } catch (error) {
    const status = error instanceof MemoImageError ? error.status : 500;
    return new Response(null, {
      status,
      headers: status >= 500 ? { ...headers, "X-Request-Id": logFailure("image.download", error) } : headers,
    });
  }
}
