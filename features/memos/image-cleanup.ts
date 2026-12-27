import "server-only";

import { and, asc, eq, inArray, like, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { memoImages as images } from "@/db/schema";
import { logFailure } from "@/lib/operations";
import { unreferencedMemoImages } from "./image-access";
import { deleteMemoImages } from "./image-storage";

const BATCH_SIZE = 50;
const pending = "deleting/";

// First commit a durable marker. The same access predicate is used by reads,
// preview and saveDocument (FOR SHARE), preventing new links once marked.
async function markUnused(userId?: number, removedIds: number[] = []) {
  return db.transaction(async (tx) => {
    const expired = and(
      userId === undefined ? undefined : eq(images.uploadedById, userId),
      lt(images.createdAt, sql`now() - interval '24 hours'`),
    );
    const candidates = await tx
      .select({ id: images.id })
      .from(images)
      .where(
        and(
          or(
            and(
              like(images.fileKey, "memos/%"),
              or(
                removedIds.length ? inArray(images.id, removedIds) : undefined,
                expired,
              ),
            ),
            and(like(images.fileKey, "uploading/memos/%"), expired),
          ),
          unreferencedMemoImages(),
        ),
      )
      .orderBy(asc(images.id))
      .limit(BATCH_SIZE)
      .for("update", { of: images, skipLocked: true });
    if (!candidates.length) return [];

    return tx
      .update(images)
      .set({
        fileKey: sql`${pending}::text || regexp_replace(${images.fileKey}, '^uploading/', '')`,
      })
      .where(
        and(
          inArray(
            images.id,
            candidates.map(({ id }) => id),
          ),
          unreferencedMemoImages(),
        ),
      )
      .returning({ fileKey: images.fileKey });
  });
}

async function finishDeletion(rows: { fileKey: string }[]) {
  if (!rows.length) return 0;
  const keys = rows.map(({ fileKey }) => fileKey);
  // Only immutable UUID paths are deleted. On failure the markers survive for retry.
  await deleteMemoImages(keys.map((key) => key.slice(pending.length)));
  const deleted = await db
    .delete(images)
    .where(and(inArray(images.fileKey, keys), unreferencedMemoImages()))
    .returning({ id: images.id });
  return deleted.length;
}

// Called by the scheduler. Retry previous jobs even for users who never sign in again.
export async function sweepMemoImages() {
  const backlog = await db
    .select({ fileKey: images.fileKey })
    .from(images)
    .where(
      and(like(images.fileKey, "deleting/memos/%"), unreferencedMemoImages()),
    )
    .orderBy(asc(images.id))
    .limit(BATCH_SIZE);
  if (backlog.length) return finishDeletion(backlog);
  return finishDeletion(await markUnused());
}

export async function cleanupExpiredUploads(
  userId: number,
  removedIds: number[] = [],
) {
  try {
    await finishDeletion(await markUnused(userId, removedIds));
  } catch (error) {
    logFailure("image.cleanup.pending", error);
  }
}
