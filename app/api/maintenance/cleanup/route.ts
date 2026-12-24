import { createHash, timingSafeEqual } from "node:crypto";
import { cleanupAuthRecords } from "@/features/auth/cleanup";
import { sweepMemoImages } from "@/features/memos/image-cleanup";
import { logFailure } from "@/lib/operations";

const headers = { "Cache-Control": "no-store" };

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  const secret = process.env.MEMO_MAINTENANCE_SECRET?.trim();
  if (!secret || secret.length < 32) return new Response(null, { status: 404, headers });
  const auth = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(auth), digest(`Bearer ${secret}`)))
    return new Response(null, { status: 403, headers });

  const [authResult, images] = await Promise.allSettled([
    cleanupAuthRecords(), sweepMemoImages(),
  ]);
  const failures: string[] = [];
  if (authResult.status === "rejected")
    failures.push(logFailure("maintenance.auth", authResult.reason));
  if (images.status === "rejected")
    failures.push(logFailure("maintenance.images", images.reason));

  return Response.json({
    ...(authResult.status === "fulfilled" ? authResult.value : {}),
    images: images.status === "fulfilled" ? images.value : null,
    failures,
  }, { status: failures.length ? 503 : 200, headers });
}
