import "server-only";
import { and, desc, eq, gte, ilike, inArray, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs as logs, memoDocuments as docs, users } from "@/db/schema";
import { requireRole } from "@/features/auth/session";
import { actionLabels, entityLabels } from "./constants";

export type AuditParams = Record<string, string | string[] | undefined>;

function contains(text: string) {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

export async function listAuditLogs(params: AuditParams) {
  await requireRole(["ADMIN"]);
  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value.trim().slice(0, 200) : "";
  };
  const validDate = (day: string) =>
    !day.startsWith("0000-") && z.iso.date().safeParse(day).success;
  const fromParam = read("from");
  const toParam = read("to");
  const filters = {
    q: read("q"),
    actor: read("actor"),
    role: read("role"),
    entity: read("entity"),
    action: read("action"),
    from: validDate(fromParam) ? fromParam : "",
    to: validDate(toParam) ? toParam : "",
  };
  const { q, actor, role, entity, action, from, to } = filters;
  const actors = await db
    .select({ id: users.id, name: users.fullName, username: users.username })
    .from(users)
    .orderBy(users.fullName, users.username);
  const actorId = actors.find(({ id }) => String(id) === actor)?.id;
  const error = (message: string) => ({
    actors,
    message,
    filters,
    rows: [],
    offset: 0,
    page: 1,
    pages: 1,
    total: 0,
  });
  if (
    (action && !Object.hasOwn(actionLabels, action)) ||
    (entity && !Object.hasOwn(entityLabels, entity)) ||
    (role && role !== "IT" && role !== "ADMIN")
  )
    return error("กรุณาเลือกตัวกรองจากรายการ");
  if (from !== fromParam || to !== toParam)
    return error("วันที่ไม่ถูกต้อง");
  if (from && to && from > to)
    return error("วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด");

  const pattern = contains(q);
  const matchingDocuments = db
    .select({ id: sql<string>`${docs.id}::text` })
    .from(docs)
    .where(
      or(ilike(docs.documentNumber, pattern), ilike(docs.subject, pattern)),
    );
  const matchingUsers = db
    .select({ id: sql<string>`${users.id}::text` })
    .from(users)
    .where(or(ilike(users.username, pattern), ilike(users.fullName, pattern)));
  const where = and(
    entity ? eq(logs.entityType, entity) : undefined,
    action ? eq(logs.action, action) : undefined,
    role === "ADMIN" || role === "IT" ? eq(logs.actorRole, role) : undefined,
    // Keep existing links that used a free-text actor name.
    actorId !== undefined
      ? eq(logs.actorId, actorId)
      : actor
        ? ilike(logs.actorName, contains(actor))
        : undefined,
    from ? gte(logs.createdAt, new Date(`${from}T00:00:00+07:00`)) : undefined,
    to
      ? lt(
          logs.createdAt,
          new Date(Date.parse(`${to}T00:00:00+07:00`) + 86400000),
        )
      : undefined,
    q
      ? or(
          ilike(logs.entityId, pattern),
          ilike(logs.reason, pattern),
          ilike(logs.action, pattern),
          and(
            eq(logs.entityType, "USER"),
            inArray(logs.entityId, matchingUsers),
          ),
          and(
            eq(logs.entityType, "MEMO"),
            inArray(logs.entityId, matchingDocuments),
          ),
          ...[
            "subject",
            "documentNumber",
            "username",
            "fullName",
            "name",
            "position",
          ].map((field) =>
            or(
              sql`(${logs.beforeData} ->> ${field}::text) ilike ${pattern}`,
              sql`(${logs.afterData} ->> ${field}::text) ilike ${pattern}`,
            ),
          ),
        )
      : undefined,
  );
  const size = 20;
  const total = await db.$count(logs, where);
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(read("page"))) || 1),
  );
  const offset = (page - 1) * size;
  const rows = await db
    .select({
      id: logs.id,
      actorId: logs.actorId,
      actorName: logs.actorName,
      role: logs.actorRole,
      action: logs.action,
      entity: logs.entityType,
      target: logs.entityId,
      reason: logs.reason,
      time: logs.createdAt,
      before: logs.beforeData,
      after: logs.afterData,
    })
    .from(logs)
    .where(where)
    .orderBy(desc(logs.createdAt), desc(logs.id))
    .limit(size)
    .offset(offset);
  return { actors, rows, total, offset, page, pages, filters, message: "" };
}
