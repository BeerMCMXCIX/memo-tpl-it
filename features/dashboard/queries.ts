import "server-only";
import { and, count, desc, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { memoDocuments as docs } from "@/db/schema";
import { requireRole } from "@/features/auth/session";

const months = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

export async function getDashboardData(requestedYear?: string) {
  await requireRole(["ADMIN", "IT"]);
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok",
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (key: string) =>
    Number(parts.find((item) => item.type === key)?.value);
  const year = part("year") + 543;
  const month = part("month");
  const day = part("day");
  const start = new Date(Date.UTC(year - 543, month - 1, day, -7));
  const end = new Date(Date.UTC(year - 543, month - 1, day + 1, -7));
  const issued = and(isNull(docs.deletedAt), isNotNull(docs.issuedAt));
  // The issue constraint ties period_key to the Bangkok year and month of issued_at.
  const [periods, recent] = await Promise.all([
    db
      .select({
        period: docs.periodKey,
        total: count(),
        cancelled:
          sql`count(*) filter (where ${docs.status} = 'CANCELLED')`.mapWith(
            Number,
          ),
        today:
          sql`count(*) filter (where ${docs.issuedAt} >= ${start.toISOString()}::timestamptz
        and ${docs.issuedAt} < ${end.toISOString()}::timestamptz)`.mapWith(
            Number,
          ),
      })
      .from(docs)
      .where(issued)
      .groupBy(docs.periodKey),
    db
      .select({
        id: docs.id,
        subject: docs.subject,
        number: docs.documentNumber,
        author: docs.preparedByName,
        issuedAt: docs.issuedAt,
        status: docs.status,
      })
      .from(docs)
      .where(issued)
      .orderBy(desc(docs.issuedAt), desc(docs.id))
      .limit(6),
  ]);

  const totals = { all: 0, today: 0, month: 0, year: 0, cancelled: 0 };
  const years = new Set([year]);
  const byMonth = new Map<string, number>();
  for (const row of periods) {
    if (!row.period) continue;
    const key = row.period.slice("IN-TP-IT-".length);
    const [periodYear, periodMonth] = key.split("/").map(Number);
    years.add(periodYear);
    byMonth.set(key, row.total);
    totals.all += row.total;
    totals.today += row.today;
    totals.cancelled += row.cancelled;
    if (year === periodYear) {
      totals.year += row.total;
      if (month === periodMonth) totals.month += row.total;
    }
  }
  const chartYear = years.has(Number(requestedYear))
    ? Number(requestedYear)
    : year;
  const series = months.map((label, i) => ({
    label,
    total: byMonth.get(`${chartYear}/${String(i + 1).padStart(2, "0")}`) ?? 0,
  }));
  return {
    now,
    year,
    month,
    day,
    totals,
    recent,
    chartYear,
    series,
    years: Array.from(years).sort((a, b) => b - a),
  };
}
