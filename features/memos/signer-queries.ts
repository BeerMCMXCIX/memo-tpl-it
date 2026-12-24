import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { memoSigners } from "@/db/schema";
import { requireRole } from "@/features/auth/session";
import type { MemoSigner } from "./types";

export async function listMemoSigners(): Promise<MemoSigner[]> {
  await requireRole(["IT", "ADMIN"]);
  return db
    .select({
      id: memoSigners.id,
      name: memoSigners.name,
      position: memoSigners.position,
      revision: memoSigners.revision,
    })
    .from(memoSigners)
    .where(eq(memoSigners.isActive, true))
    .orderBy(memoSigners.name, memoSigners.position);
}
