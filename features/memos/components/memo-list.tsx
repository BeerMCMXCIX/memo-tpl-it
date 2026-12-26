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
import { Input } from "@/components/ui/input";
import { listMemos, type Search } from "../queries";
import { statusLabels } from "../types";

const path = "/memos";
const tabs = { all: "ทั้งหมด", ...statusLabels };
const keys = ["all", "DRAFT", "ISSUED", "CANCELLED"] as const;
const number = new Intl.NumberFormat("th-TH");
const monthNames = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];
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
  const activeCount = base.size - Number(base.has("q")) + Number(history);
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
          <h1 className="text-2xl font-semibold">จัดการเอกสาร</h1>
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
        search={filters.q}
        activeCount={activeCount}
        placeholder="ค้นหาเลขที่เอกสารหรือเรื่อง"
      >
        {status && <input type="hidden" name="status" value={status} />}
        <CreatorFilter
          authors={authors}
          creator={filters.creator}
          mine={Boolean(filters.mine)}
        />
        <label className="grid min-w-0 content-start gap-1">
          วันที่
          <Input
            type="number"
            min={1}
            max={31}
            name="day"
            defaultValue={filters.day}
            placeholder="ทุกวัน"
            className="h-9"
          />
        </label>
        <label className="grid min-w-0 content-start gap-1">
          เดือน
          <select
            name="month"
            defaultValue={filters.month ?? ""}
            className={selectClass}
          >
            <option value="">ทุกเดือน</option>
            {monthNames.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 content-start gap-1">
          ปี พ.ศ.
          <Input
            type="number"
            name="year"
            min={544}
            max={9999}
            defaultValue={filters.year}
            placeholder="ทุกปี"
            className="h-9"
          />
        </label>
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
        พบ {number.format(total)} รายการ · กรองตาม{dateField} เวลาไทย · เรียงตาม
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
                  : "เริ่มจัดทำ Memo แล้วบันทึกเป็นฉบับร่าง"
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
