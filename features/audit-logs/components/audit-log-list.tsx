import { EmptyState } from "@/components/feedback/empty-state";
import { ResultPagination } from "@/components/ui/result-pagination";
import { ListFilters } from "@/components/ui/list-filters";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { statusLabels } from "@/features/memos/types";
import {
  actionLabels,
  displayActionLabels,
  entityLabels,
  fieldLabels,
} from "../constants";
import { listAuditLogs, type AuditParams } from "../queries";

const dateTime = new Intl.DateTimeFormat("th-TH", {
  calendar: "buddhist",
  timeZone: "Asia/Bangkok",
  dateStyle: "medium",
  timeStyle: "medium",
});

function display(value: unknown) {
  if (typeof value === "boolean") return value ? "ใช่" : "ไม่";
  if (typeof value === "number") return String(value);
  if (typeof value !== "string") return "—";
  if (value === "ISSUED" || value === "CANCELLED" || value === "DRAFT")
    return statusLabels[value];
  return value;
}

type Snapshot = Record<string, unknown> | null;
function Changes({ before, after }: { before: Snapshot; after: Snapshot }) {
  const entries = Object.entries(fieldLabels).filter(
    ([key]) =>
      before?.[key] !== after?.[key] ||
      (key === "documentNumber" && after?.[key]),
  );
  if (!entries.length) return null;
  return (
    <dl className="mt-3 divide-y rounded-lg border bg-background px-3">
      {entries.map(([key, label]) => (
        <div key={key} className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="wrap-anywhere">
            {before && before[key] !== after?.[key] && (
              <span className="text-muted-foreground">
                {display(before[key])} →{" "}
              </span>
            )}
            {display(after?.[key])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function summary(snapshot: Snapshot) {
  return [
    snapshot?.documentNumber,
    snapshot?.subject,
    snapshot?.username,
    snapshot?.name,
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" · ");
}

const selectClass = "h-9 w-full min-w-0 rounded-lg border bg-background px-2";

export async function AuditLogList({
  searchParams,
}: {
  searchParams: Promise<AuditParams>;
}) {
  const { rows, filters, message, page, pages, total } = await listAuditLogs(
    await searchParams,
  );
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value) query.set(key, value);
  const activeCount = query.size - Number(query.has("q"));
  return (
    <div className="space-y-5 text-sm">
      <ListFilters
        key={query.toString()}
        path="/audit-logs"
        search={filters.q}
        activeCount={activeCount}
        placeholder="ค้นหาเลขเอกสาร เรื่อง ชื่อผู้ใช้ ผู้ลงนาม หรือ ID"
      >
        <label className="grid gap-1">
          ผู้ดำเนินการ
          <Input
            name="actor"
            className="h-9"
            maxLength={100}
            placeholder="ชื่อหรือ ID"
            defaultValue={filters.actor}
          />
        </label>
        <label className="grid gap-1">
          สิทธิ์ขณะดำเนินการ
          <select
            className={selectClass}
            name="role"
            defaultValue={filters.role}
          >
            <option value="">ทุกสิทธิ์</option>
            <option>ADMIN</option>
            <option>IT</option>
          </select>
        </label>
        <label className="grid min-w-0 gap-1">
          ประเภทข้อมูล
          <select
            className={selectClass}
            name="entity"
            defaultValue={filters.entity}
          >
            <option value="">ทุกประเภท</option>
            {Object.entries(entityLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1">
          เหตุการณ์
          <select
            className={selectClass}
            name="action"
            defaultValue={filters.action}
          >
            <option value="">ทุกเหตุการณ์</option>
            {Object.entries(actionLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1">
          ตั้งแต่วันที่
          <Input
            type="date"
            name="from"
            className="h-9"
            defaultValue={filters.from}
          />
        </label>
        <label className="grid min-w-0 gap-1">
          ถึงวันที่
          <Input
            type="date"
            name="to"
            className="h-9"
            defaultValue={filters.to}
          />
        </label>
      </ListFilters>
      {message ? (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      ) : (
        <>
          <p role="status" className="text-muted-foreground">
            {total.toLocaleString("th-TH")} รายการ · เวลาไทย · เรียงจากล่าสุด
          </p>
          <div className="divide-y rounded-xl border bg-card shadow-sm">
            {rows.length === 0 && (
              <EmptyState
                filtered={query.size > 0}
                title={
                  query.size ? "ไม่พบเหตุการณ์ที่ตรงกัน" : "ยังไม่มีประวัติ"
                }
                description={
                  query.size
                    ? "ลองเปลี่ยนช่วงวันที่หรือล้างตัวกรอง"
                    : "เหตุการณ์ของผู้ใช้งานจะแสดงที่นี่"
                }
              >
                {query.size > 0 && (
                  <Button asChild variant="outline">
                    <Link href="/audit-logs">ล้างตัวกรอง</Link>
                  </Button>
                )}
              </EmptyState>
            )}
            {rows.map((row) => (
              <details key={String(row.id)} className="open:bg-muted/30">
                <summary className="cursor-pointer rounded-lg p-4 hover:bg-muted/50 focus-visible:outline-teal-700">
                  <span className="inline-grid w-[calc(100%-1.5rem)] gap-2 align-middle lg:grid-cols-[11rem_minmax(0,1fr)_12rem]">
                    <time
                      dateTime={row.time.toISOString()}
                      className="text-muted-foreground"
                    >
                      {dateTime.format(row.time)}
                    </time>
                    <span className="min-w-0">
                      <span
                        className={
                          row.action === "USER_LOGIN_FAILED"
                            ? "font-medium text-red-700"
                            : "font-medium text-teal-700"
                        }
                      >
                        {displayActionLabels[row.action] ?? row.action}
                      </span>
                      <span className="mt-1 block truncate text-muted-foreground">
                        {summary(row.after) ||
                          summary(row.before) ||
                          `${entityLabels[row.entity] ?? row.entity} · ${row.target}`}
                      </span>
                    </span>
                    <span className="wrap-anywhere">
                      {row.actorName} · {row.role}
                    </span>
                  </span>
                </summary>
                <div className="px-5 pb-5 wrap-anywhere">
                  <p>
                    {entityLabels[row.entity] ?? row.entity} · {row.target}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    เหตุการณ์ {String(row.id)} · {row.action} · ผู้ดำเนินการ{" "}
                    {row.actorId}
                  </p>
                  {row.reason && (
                    <p className="mt-3 whitespace-pre-wrap">
                      เหตุผลการยกเลิก · {row.reason}
                    </p>
                  )}
                  <Changes before={row.before} after={row.after} />
                </div>
              </details>
            ))}
          </div>
          <ResultPagination
            path="/audit-logs"
            query={query.toString()}
            page={page}
            pages={pages}
          />
        </>
      )}
    </div>
  );
}
