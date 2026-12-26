import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, memoDocuments as docs, users } from "@/db/schema";
import { requireRole } from "@/features/auth/session";
import { canViewMemo } from "./permissions";

export async function getMemo(id: string) {
  const actor = await requireRole(["ADMIN", "IT"]);
  if (!z.uuid().safeParse(id).success) notFound();
  const [memo] = await db.select().from(docs).where(eq(docs.id, id)).limit(1);
  if (!memo || !canViewMemo(actor, memo)) notFound();
  return { actor, memo };
}

export async function getMemoDetail(id: string) {
  const data = await getMemo(id);
  const events = await db
    .select({
      action: auditLogs.action,
      actor: auditLogs.actorName,
      time: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityType, "MEMO"), eq(auditLogs.entityId, id)))
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id));
  return { ...data, events };
}

export type Search = Record<string, string | string[] | undefined>;
const size = 20;

export async function listMemos(params: Search) {
  const actor = await requireRole(["ADMIN", "IT"]);
  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value.trim().slice(0, 200) : "";
  };
  function number(key: string, max: number) {
    const value = Number(read(key));
    return Number.isInteger(value) && value > 0 && value <= max
      ? value
      : undefined;
  }
  const q = read("q");
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const mine = read("mine") === "1";
  const creator = mine ? undefined : number("creator", 2147483647);
  const authorId = mine ? actor.id : creator;
  const year = number("year", 9999);
  const month = number("month", 12);
  const day = number("day", 31);
  const sort = read("sort") === "asc" ? "asc" : undefined;
  const parsed = z
    .enum(["DRAFT", "ISSUED", "CANCELLED"])
    .safeParse(read("status"));
  const status = parsed.success ? parsed.data : undefined;
  const history = !status && read("scope") === "history";
  // Date filtering always matches Dashboard and legacy links, independently of sorting.
  const date = sql`coalesce(${docs.issuedAt}, ${docs.createdAt})`;
  const local = sql`(${date} AT TIME ZONE 'Asia/Bangkok')`;
  const base = and(
    isNull(docs.deletedAt),
    authorId ? eq(docs.createdById, authorId) : undefined,
    q
      ? or(ilike(docs.subject, pattern), ilike(docs.documentNumber, pattern))
      : undefined,
    day ? sql`extract(day from ${local}) = ${day}` : undefined,
    month ? sql`extract(month from ${local}) = ${month}` : undefined,
    year ? sql`extract(year from ${local}) = ${year - 543}` : undefined,
  );
  const [groups, authors] = await Promise.all([
    db
      .select({ status: docs.status, total: count() })
      .from(docs)
      .where(base)
      .groupBy(docs.status),
    db
      .selectDistinct({ id: users.id, name: users.fullName })
      .from(users)
      .innerJoin(docs, eq(docs.createdById, users.id))
      .where(isNull(docs.deletedAt))
      .orderBy(users.fullName, users.id),
  ]);
  const counts = { DRAFT: 0, ISSUED: 0, CANCELLED: 0, all: 0 };
  for (const group of groups) {
    counts[group.status] = group.total;
    counts.all += group.total;
  }
  const total = history
    ? counts.ISSUED + counts.CANCELLED
    : counts[status ?? "all"];
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(number("page", 100000000) ?? 1, pages);
  const order = sort ? asc : desc;
  const orderDate =
    status === "DRAFT"
      ? docs.updatedAt
      : status === "CANCELLED"
        ? docs.cancelledAt
        : date;
  const rows = await db
    .select({
      id: docs.id,
      subject: docs.subject,
      number: docs.documentNumber,
      status: docs.status,
      author: docs.preparedByName,
      issuedAt: docs.issuedAt,
      createdAt: docs.createdAt,
      updatedAt: docs.updatedAt,
      cancelledAt: docs.cancelledAt,
    })
    .from(docs)
    .where(
      and(
        base,
        status
          ? eq(docs.status, status)
          : history
            ? inArray(docs.status, ["ISSUED", "CANCELLED"])
            : undefined,
      ),
    )
    .orderBy(order(orderDate), order(docs.id))
    .limit(size)
    .offset((page - 1) * size);

  const filters = {
    q,
    day,
    month,
    year,
    creator,
    mine: mine ? "1" : undefined,
    sort,
  };
  return {
    rows,
    authors,
    page,
    pages,
    total,
    counts,
    filters,
    status,
    history,
  };
}
