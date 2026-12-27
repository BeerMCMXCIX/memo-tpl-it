import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { listMemos } from "../queries";
import { formatMemoDate } from "../types";
import { MemoStatusBadge } from "./memo-row";

type Results = Pick<
  Awaited<ReturnType<typeof listMemos>>,
  "rows" | "status" | "history"
>;

function DateCell({ label, date }: { label: string; date: Date | null }) {
  return (
    <div className="text-xs text-muted-foreground lg:text-sm">
      <span className="lg:sr-only">{label} </span>
      {date && (
        <time dateTime={date.toISOString()}>{formatMemoDate(date)}</time>
      )}
    </div>
  );
}

export function MemoResults({ rows, status, history }: Results) {
  const draft = status === "DRAFT";
  const cancelled = status === "CANCELLED";
  const primary = draft
    ? "วันที่สร้าง"
    : status || history
      ? "วันที่ออก"
      : "วันที่ออก / สร้าง";
  const secondary = draft
    ? "แก้ไขล่าสุด"
    : cancelled
      ? "วันที่ยกเลิก"
      : !status
        ? "สถานะ"
        : null;
  const grid = secondary
    ? "lg:grid-cols-[minmax(0,1fr)_minmax(6rem,0.5fr)_8rem_8rem_1rem]"
    : "lg:grid-cols-[minmax(0,1fr)_minmax(6rem,0.5fr)_8rem_1rem]";

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div
        aria-hidden="true"
        className={`hidden items-center gap-3 border-b bg-muted/50 px-4 py-3 text-xs font-medium text-muted-foreground lg:grid ${grid}`}
      >
        <span>{draft ? "เรื่อง" : "เลขที่เอกสาร / เรื่อง"}</span>
        <span>{draft ? "ผู้สร้าง" : status || history ? "ผู้ออกเอกสาร" : "ผู้ออก / ผู้สร้างร่าง"}</span>
        <span>{primary}</span>
        {secondary && (
          <span className={!status ? "text-right" : ""}>{secondary}</span>
        )}
      </div>
      <ul className="divide-y">
        {rows.map((memo) => (
          <li key={memo.id}>
            <Link
              href={`/memos/${memo.id}`}
              className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 ${grid}`}
            >
              <div className="min-w-0">
                {!draft && (
                  <p className="mb-1 text-xs font-medium wrap-anywhere text-teal-700">
                    {memo.number ?? "ยังไม่ออกเลข"}
                  </p>
                )}
                <p
                  className="line-clamp-2 font-medium wrap-anywhere group-hover:text-teal-800"
                  title={memo.subject}
                >
                  {memo.subject}
                </p>
              </div>
              <p
                className="col-start-1 row-start-2 truncate text-muted-foreground lg:col-auto lg:row-auto"
                title={memo.author}
              >
                <span className="sr-only">{memo.issuedAt ? "ผู้ออกเอกสาร" : "ผู้สร้าง"} </span>
                {memo.author}
              </p>
              <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-1 lg:contents">
                <DateCell
                  date={memo.issuedAt ?? memo.createdAt}
                  label={memo.issuedAt ? "วันที่ออก" : "วันที่สร้าง"}
                />
                {draft && (
                  <DateCell date={memo.updatedAt} label="แก้ไขล่าสุด" />
                )}
                {cancelled && (
                  <DateCell date={memo.cancelledAt} label="วันที่ยกเลิก" />
                )}
              </div>
              {!status && (
                <div className="col-start-2 row-start-1 justify-self-end lg:col-auto lg:row-auto">
                  <MemoStatusBadge status={memo.status} />
                </div>
              )}
              <ChevronRight
                aria-hidden="true"
                className="col-start-2 row-start-2 size-4 justify-self-end text-muted-foreground group-hover:text-teal-700 lg:col-auto lg:row-auto"
              />
              <span className="sr-only">เปิดรายละเอียดและจัดการ</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
