import "server-only";
import type { db } from "@/db";
import { auditLogs, type PublicUser } from "@/db/schema";

type Event = Pick<
  typeof auditLogs.$inferInsert,
  "action" | "entityType" | "entityId" | "beforeData" | "afterData" | "reason"
>;

export async function recordAudit(
  writer: Pick<typeof db, "insert">,
  actor: Pick<PublicUser, "id" | "role" | "fullName">,
  event: Event,
) {
  await writer.insert(auditLogs).values({
    ...event,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
  });
}
