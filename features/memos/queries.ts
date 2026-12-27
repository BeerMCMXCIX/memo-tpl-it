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
import { memoDocuments as docs, users } from "@/db/schema";
import { requireRole } from "@/features/auth/session";
import { canViewMemo } from "./permissions";

export async function getMemo(id: string) {
  const actor = await requireRole(["ADMIN", "IT"]);
  if (!z.uuid().safeParse(id).success) notFound();
  const [memo] = await db.select().from(docs).where(eq(docs.id, id)).limit(1);
  if (!memo || !canViewMemo(actor, memo)) notFound();
  return { actor, memo };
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
  // Missing or invalid selections always fall back to the signed-in user.
  const creator = read("mine") === "1" ? undefined
    : read("creator") === "all" ? "all" : number("creator", 2147483647);
  const authorId = creator === "all" ? undefined : creator ?? actor.id;
  const owner = sql<number>`coalesce(${docs.issuedById}, ${docs.createdById})`;

  // Keep month/year drill-down links from Dashboard and old bookmarked filters.
  const year = number("year", 9999);
  const month = number("month", 12);
  const day = number("day", 31);
  const legacyDate = year && year > 543 && month && day
    ? [String(year - 543).padStart(4, "0"), String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-")
    : "";
  function parseDate(value: string) {
    const parsed = z.iso.date().safeParse(value);
    return parsed.success && !parsed.data.startsWith("0000-") ? parsed.data : undefined;
  }

  const from = parseDate(read("date") || legacyDate);
  const to = parseDate(read("dateTo"));
  const selectedDate = from && to && to < from ? to : from ?? to;
  const dateTo = from && to && from !== to ? (to < from ? from : to) : undefined;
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
    authorId ? eq(owner, authorId) : undefined,
    q
      ? or(ilike(docs.subject, pattern), ilike(docs.documentNumber, pattern))
      : undefined,
    selectedDate
      ? sql`${local}::date between ${selectedDate}::date and ${dateTo ?? selectedDate}::date`
      : and(
          day ? sql`extract(day from ${local}) = ${day}` : undefined,
          month ? sql`extract(month from ${local}) = ${month}` : undefined,
          year ? sql`extract(year from ${local}) = ${year - 543}` : undefined,
        ),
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
      .innerJoin(docs, eq(owner, users.id))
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
      author: users.fullName,
      issuedAt: docs.issuedAt,
      createdAt: docs.createdAt,
      updatedAt: docs.updatedAt,
      cancelledAt: docs.cancelledAt,
    })
    .from(docs)
    .innerJoin(users, eq(owner, users.id))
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
    date: selectedDate,
    dateTo,
    day: selectedDate ? undefined : day,
    month: selectedDate ? undefined : month,
    year: selectedDate ? undefined : year,
    creator: creator === actor.id ? undefined : creator,
    sort,
  } as const;
  return {
    rows,
    authors: authors.filter(({ id }) => id !== actor.id),
    page,
    pages,
    total,
    counts,
    filters,
    status,
    history,
  };
}
