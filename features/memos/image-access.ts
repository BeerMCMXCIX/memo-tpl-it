import "server-only";
import { sql } from "drizzle-orm";
import {
  memoDocumentImages,
  memoDocuments,
  memoImages,
  type PublicUser,
} from "@/db/schema";

export function unreferencedMemoImages() {
  return sql`not exists (
    select 1 from ${memoDocumentImages}
    where ${memoDocumentImages.imageId} = ${memoImages.id}
  )`;
}

// Both roles can read all non-deleted department documents.
// An unattached upload is private to its uploader or an administrator.
export function accessibleMemoImages(actor: PublicUser) {
  // Staged uploads and committed deletion jobs are never attachable, even by ADMIN.
  const ready = sql`${memoImages.fileKey} like 'memos/%'`;
  if (actor.role === "ADMIN") return ready;
  return sql`${ready} and (
    (${memoImages.uploadedById} = ${actor.id} and ${unreferencedMemoImages()})
    or exists (
      select 1 from ${memoDocumentImages}
      join ${memoDocuments} on ${memoDocuments.id} = ${memoDocumentImages.memoId}
      where ${memoDocumentImages.imageId} = ${memoImages.id}
        and ${memoDocuments.deletedAt} is null
    )
  )`;
}
