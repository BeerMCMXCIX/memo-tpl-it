import { EmptyState } from "@/components/feedback/empty-state";
import { ResultPagination } from "@/components/ui/result-pagination";
import { ListFilters } from "@/components/ui/list-filters";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  actionLabels,
  displayActionLabels,
  entityLabels,
} from "../constants";
import { listAuditLogs, type AuditParams } from "../queries";

const dateTime = new Intl.DateTimeFormat("th-TH", {
  calendar: "buddhist",
  timeZone: "Asia/Bangkok",
  dateStyle: "medium",
  timeStyle: "medium",
});

function summary(snapshot: Record<string, unknown> | null) {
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
  const { actors, rows, filters, message, page, pages, total, offset } =
    await listAuditLogs(await searchParams);
  const names = new Set<string>();
  const duplicates = new Set<string>();
  for (const { name } of actors) {
    if (names.has(name)) duplicates.add(name);
    names.add(name);
  }
  const legacyActor = filters.actor && !actors.some(({ id }) => String(id) === filters.actor);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value) query.set(key, value);
  const activeCount =
    query.size - Number(query.has("q")) - Number(Boolean(filters.from && filters.to));
  return (
    <div className="space-y-5 text-sm">
      <ListFilters
        key={query.toString()}
        path="/audit-logs"
        showApplyButton={false}
        search={filters.q}
        activeCount={activeCount}
        placeholder="ค้นหาเลขเอกสาร เรื่อง ชื่อผู้ใช้ ผู้ลงนาม หรือ ID"
      >
        <label className="grid gap-1">
          ผู้ดำเนินการ
          <select className={selectClass} name="actor" defaultValue={filters.actor}>
            <option value="">ทั้งหมด</option>
            {legacyActor && (
              <option value={filters.actor}>ค้นหาเดิม · {filters.actor}</option>
            )}
            {actors.map(({ id, name, username }) => (
              <option key={id} value={id}>
                {duplicates.has(name) ? `${name} (${username})` : name}
              </option>
            ))}
          </select>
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
        <DateRangePicker
          date={filters.from || undefined}
          dateTo={filters.to || undefined}
        />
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
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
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
            {rows.length > 0 && (
              <table
                aria-label="ประวัติการดำเนินการ"
                className="w-full table-fixed text-left max-md:block"
              >
                <thead className="border-b bg-muted/50 text-xs text-muted-foreground max-md:sr-only">
                  <tr>
                    <th scope="col" className="w-16 px-3 py-3 text-center font-medium">
                      <span aria-hidden="true">#</span>
                      <span className="sr-only">ลำดับ</span>
                    </th>
                    <th scope="col" className="w-48 px-3 py-3 font-medium">วันที่และเวลา</th>
                    <th scope="col" className="px-3 py-3 font-medium">เหตุการณ์</th>
                    <th scope="col" className="w-48 px-3 py-3 font-medium">ผู้ดำเนินการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y max-md:block">
                  {rows.map((row, index) => (
                    <tr
                      key={String(row.id)}
                      className="align-top max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-x-3 max-md:gap-y-1 max-md:p-4"
                    >
                      <td className="text-center text-muted-foreground tabular-nums max-md:row-span-3 md:px-3 md:py-4">
                        <span className="md:hidden">#</span>
                        {offset + index + 1}
                      </td>
                      <td className="text-muted-foreground md:px-3 md:py-4">
                        <time dateTime={row.time.toISOString()}>
                          {dateTime.format(row.time)}
                        </time>
                      </td>
                      <td className="min-w-0 md:px-3 md:py-4">
                        <span
                          className={
                            row.action === "USER_LOGIN_FAILED"
                              ? "font-medium text-red-700"
                              : "font-medium text-teal-700"
                          }
                        >
                          {displayActionLabels[row.action] ?? "เหตุการณ์อื่น"}
                        </span>
                        <span className="mt-1 block truncate text-muted-foreground">
                          {summary(row.after) ||
                            summary(row.before) ||
                            entityLabels[row.entity] ||
                            "—"}
                        </span>
                      </td>
                      <td className="wrap-anywhere md:px-3 md:py-4">
                        {row.actorName} · {row.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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
