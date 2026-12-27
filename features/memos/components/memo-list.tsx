import { EmptyState } from "@/components/feedback/empty-state";
import { ListLoading } from "@/components/feedback/list-loading";
import { ResultPagination } from "@/components/ui/result-pagination";
import { ListFilters } from "@/components/ui/list-filters";
import { FilePlus2, History, X } from "lucide-react";
import { MemoResults } from "./memo-results";
import { CreatorFilter } from "./creator-filter";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { MemoDateRange } from "./memo-date-range";
import { listMemos, type Search } from "../queries";
import { formatMemoDate, statusLabels } from "../types";

const path = "/memos";
const tabs = { all: "ทั้งหมด", ...statusLabels };
const keys = ["all", "DRAFT", "ISSUED", "CANCELLED"] as const;
const number = new Intl.NumberFormat("th-TH");
type Props = { searchParams: Promise<Search> };

function href(query: URLSearchParams) {
  return query.size ? `${path}?${query}` : path;
}

export function MemoList(props: Props) {
  return (
    <Suspense fallback={<ListLoading label="กำลังโหลดรายการและจำนวนเอกสาร…" />}>
      <Results {...props} />
    </Suspense>
  );
}

async function Results({ searchParams }: Props) {
  const result = await listMemos(await searchParams);
  const {
    rows,
    authors,
    total,
    page,
    pages,
    filters,
    counts,
    status,
    history,
  } = result;
  const base = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) base.set(key, String(value));
  }
  const query = new URLSearchParams(base);
  if (status) query.set("status", status);
  if (history) query.set("scope", "history");
  const resetHref = status ? `${path}?status=${status}` : path;
  const period = [
    filters.day && `วันที่ ${filters.day}`,
    filters.month &&
      new Intl.DateTimeFormat("th-TH", {
        month: "long",
        timeZone: "UTC",
      }).format(Date.UTC(2000, filters.month - 1, 1)),
    filters.year && `พ.ศ. ${filters.year}`,
  ].filter(Boolean);
  const activeCount =
    base.size -
    Number(base.has("q")) +
    Number(history) -
    Math.max(0, period.length - 1) -
    Number(Boolean(filters.dateTo));
  const ownerLabel = !filters.creator
    ? ""
    : filters.creator === "all"
      ? "ทั้งหมด"
      : (authors.find(({ id }) => id === filters.creator)?.name ??
        "ไม่พบชื่อผู้ใช้");
  const filtered = base.size > 0 || history;
  const selectClass = "h-9 min-w-0 rounded-lg border bg-background px-2";
  const sortField =
    status === "DRAFT"
      ? "เวลาแก้ไข"
      : status === "CANCELLED"
        ? "เวลายกเลิก"
        : history || status
          ? "เวลาออกเอกสาร"
          : "เวลาออกหรือสร้าง";
  const dateField =
    status === "DRAFT"
      ? "วันที่สร้าง"
      : history || status
        ? "วันที่ออกเอกสาร"
        : "วันที่ออกเอกสาร หรือวันที่สร้างสำหรับร่าง";

  return (
    <section className="mx-auto w-full min-w-0 max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">เอกสาร</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ค้นหาและจัดการบันทึกข้อความภายในแผนก IT
          </p>
        </div>
        <Button asChild className="bg-teal-700 text-white hover:bg-teal-800">
          <Link href="/memos/new">
            <FilePlus2 />
            สร้าง Memo
          </Link>
        </Button>
      </div>
      <nav
        aria-label="สถานะเอกสาร"
        className="flex max-w-full gap-1 overflow-x-auto border-b sm:gap-4"
      >
        {keys.map((key) => {
          const target = new URLSearchParams(base);
          if (key !== "all") target.set("status", key);
          const current = !history && key === (status ?? "all");
          return (
            <Link
              key={key}
              href={href(target)}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 ${
                current
                  ? "border-teal-700 text-teal-700"
                  : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              {tabs[key]}
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${current ? "bg-teal-50 text-teal-800" : "bg-muted"}`}
              >
                {number.format(counts[key])}
              </span>
            </Link>
          );
        })}
      </nav>
      {history && (
        <Link
          href={href(base)}
          className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-100"
        >
          <History className="size-4" />
          เคยออกเลข รวมฉบับยกเลิก · {number.format(total)}
          <X className="size-4" />
          <span className="sr-only">ยกเลิกตัวกรองนี้</span>
        </Link>
      )}
      <ListFilters
        key={query.toString()}
        path={path}
        resetHref={resetHref}
        showApplyButton={false}
        search={filters.q}
        activeCount={activeCount}
        placeholder="ค้นหาเลขที่เอกสารหรือเรื่อง"
      >
        {status && <input type="hidden" name="status" value={status} />}
        <CreatorFilter
          authors={authors}
          creator={filters.creator}
          label={
            status === "DRAFT"
              ? "ผู้สร้าง"
              : history || status
                ? "ผู้ออกเอกสาร"
                : "ผู้ออกเอกสาร / ฉบับร่าง"
          }
        />
        <MemoDateRange
          date={filters.date}
          dateTo={filters.dateTo}
          year={filters.year}
          month={filters.month}
          day={filters.day}
          period={period.join(" ")}
        />
        <label className="grid min-w-0 content-start gap-1">
          เรียงตาม{sortField}
          <select
            className={selectClass}
            name="sort"
            defaultValue={filters.sort ?? ""}
          >
            <option value="">ล่าสุดก่อน</option>
            <option value="asc">เก่าสุดก่อน</option>
          </select>
        </label>
        {!status && (
          <label className="flex cursor-pointer items-center gap-2">
            <input
              className="size-4 accent-teal-700"
              type="checkbox"
              name="scope"
              value="history"
              defaultChecked={history}
            />
            เฉพาะเอกสารที่เคยออกเลข (รวมยกเลิก)
          </label>
        )}
      </ListFilters>
      <p role="status" className="text-sm text-muted-foreground">
        {ownerLabel && `${ownerLabel} · `}พบ {number.format(total)} รายการ
        {filters.date && ` · ${formatMemoDate(filters.date)}`}
        {filters.dateTo && ` – ${formatMemoDate(filters.dateTo)}`} · กรองตาม
        {dateField} เวลาไทย · เรียงตาม
        {sortField} ({filters.sort ? "เก่าสุดก่อน" : "ล่าสุดก่อน"})
      </p>
      {rows.length ? (
        <MemoResults rows={rows} history={history} status={status} />
      ) : (
        <EmptyState
          filtered={filtered}
          title={
            filtered
              ? "ไม่พบเอกสารที่ตรงกัน"
              : status
                ? `ยังไม่มีรายการใน “${tabs[status]}”`
                : "ยังไม่มีเอกสาร"
          }
          description={
            filtered
              ? "ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง"
              : status === "CANCELLED"
                ? "เอกสารที่ยกเลิกจะแสดงที่นี่"
                : status === "ISSUED"
                  ? "ยืนยันออกเลขจากฉบับร่างเพื่อให้เอกสารแสดงที่นี่"
                  : "เลือก ทั้งหมด ในตัวกรองเพิ่มเติมเพื่อดูเอกสารของผู้อื่น หรือสร้าง Memo ใหม่"
          }
        >
          <Button asChild variant="outline">
            {filtered ? (
              <Link href={resetHref}>ล้างตัวกรอง</Link>
            ) : status === "ISSUED" ? (
              <Link href="/memos?status=DRAFT">ดูฉบับร่าง</Link>
            ) : status === "CANCELLED" ? (
              <Link href={path}>ดูทั้งหมด</Link>
            ) : (
              <Link href="/memos/new">สร้าง Memo</Link>
            )}
          </Button>
        </EmptyState>
      )}
      <ResultPagination
        path={path}
        query={query.toString()}
        page={page}
        pages={pages}
      />
    </section>
  );
}
