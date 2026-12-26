import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatMemoDate, statusLabels } from "../types";

type Row = {
  id: string;
  subject: string;
  number: string | null;
  author: string;
  status: keyof typeof statusLabels;
  issuedAt: Date | null;
  createdAt?: Date;
};

const colors = {
  DRAFT: "bg-amber-50 text-amber-900 ring-amber-200",
  ISSUED: "bg-teal-50 text-teal-800 ring-teal-200",
  CANCELLED: "bg-red-50 text-red-800 ring-red-200",
};

export function MemoStatusBadge({ status }: { status: Row["status"] }) {
  return (
    <span
      className={`w-fit justify-self-end rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${colors[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

export function MemoRow({ memo }: { memo: Row }) {
  const date = memo.issuedAt ?? memo.createdAt;
  return (
    <Link
      href={`/memos/${memo.id}`}
      className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg px-4 py-4 text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-teal-700 lg:grid-cols-[minmax(0,1fr)_11rem_8rem_1rem]"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-teal-700 wrap-anywhere">
          {memo.number ?? "ยังไม่ออกเลข"}
        </p>
        <p
          className="mt-1 line-clamp-2 font-medium wrap-anywhere group-hover:text-teal-800"
          title={memo.subject}
        >
          {memo.subject}
        </p>
      </div>
      <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap gap-x-3 text-xs text-muted-foreground lg:col-span-1 lg:row-start-auto lg:block lg:text-sm">
        {date && (
          <time dateTime={date.toISOString()}>{formatMemoDate(date)}</time>
        )}
        <p className="truncate" title={memo.author}>
          {memo.author}
        </p>
      </div>
      <MemoStatusBadge status={memo.status} />
      <ChevronRight
        aria-hidden="true"
        className="hidden size-4 text-muted-foreground group-hover:text-teal-700 lg:block"
      />
    </Link>
  );
}
