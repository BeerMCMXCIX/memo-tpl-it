import { MemoStatusBadge } from "@/features/memos/components/memo-row";
import { ListLoading } from "@/components/feedback/list-loading";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DocumentActions } from "@/features/memos/components/document-actions";
import {
  canEditMemo,
  canIssueMemo,
  canCancelMemo,
  canDeleteMemo,
} from "@/features/memos/permissions";
import { getMemoDetail } from "@/features/memos/queries";
import { formatMemoDate } from "@/features/memos/types";

type Props = { params: Promise<{ id: string }> };
const labels: Record<string, string> = {
  MEMO_CREATED: "สร้างฉบับร่าง",
  MEMO_UPDATED: "แก้ไขฉบับร่าง",
  MEMO_ISSUED: "ออกเอกสาร",
  MEMO_CANCELLED: "ยกเลิกเอกสาร",
  MEMO_PRINT_REQUESTED: "ขอพิมพ์เอกสาร",
};

async function Detail({ params }: Props) {
  const { actor, memo, events } = await getMemoDetail((await params).id);
  const path = `/memos/${memo.id}`;
  const actions: ("issue" | "cancel" | "delete")[] = [];
  if (canIssueMemo(actor, memo)) actions.push("issue");
  if (canCancelMemo(actor, memo)) actions.push("cancel");
  if (canDeleteMemo(actor, memo)) actions.push("delete");
  return (
    <section className="mx-auto min-w-0 max-w-7xl space-y-5">
      <Link href="/memos" className="text-sm text-teal-700">
        ← จัดการเอกสาร
      </Link>
      <div className="space-y-2 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <MemoStatusBadge status={memo.status} />
          <span>{memo.documentNumber ?? "ยังไม่ออกเลข"}</span>
        </div>
        <h1 className="text-xl font-semibold sm:text-2xl">{memo.subject}</h1>
        <p className="text-sm">เสนอ {memo.recipient}</p>
        <p className="text-sm text-muted-foreground">
          จัดทำโดย {memo.preparedByName} ·{" "}
          {memo.issuedAt ? "ออกเมื่อ " : "สร้างเมื่อ "}
          {formatMemoDate(memo.issuedAt ?? memo.createdAt)}
        </p>
      </div>
      {memo.cancelledAt && (
        <p className="rounded-lg bg-red-50 p-4 text-red-800 wrap-anywhere">
          ยกเลิกเมื่อ {formatMemoDate(memo.cancelledAt)} ·{" "}
          {memo.cancellationReason}
        </p>
      )}
      <div className="flex flex-wrap gap-2 [&>a]:min-h-10 [&>button]:min-h-10 max-sm:[&>*]:grow">
        {canEditMemo(actor, memo) && (
          <Button asChild variant="outline">
            <Link href={`${path}/edit`}>แก้ไขร่าง</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href={`${path}/print`} target="_blank" prefetch={false}>
            พิมพ์ / บันทึก PDF
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/memos/new?copy=${memo.id}`}>
            สร้างฉบับใหม่จากเอกสารนี้
          </Link>
        </Button>
        <DocumentActions
          key={`${memo.id}-${memo.revision}`}
          actions={actions}
          id={memo.id}
          revision={memo.revision}
          subject={memo.subject}
        />
      </div>
      <p className="text-xs text-muted-foreground lg:hidden">
        เลื่อนภายในตัวอย่างเพื่อดูกระดาษ A4 ทั้งหน้า
      </p>
      <iframe
        title="ตัวอย่างเอกสาร A4"
        className="h-[75svh] w-full rounded-xl border"
        src={`${path}/print?preview=1&revision=${memo.revision}`}
      />
      <h2 className="font-semibold">ประวัติเอกสาร</h2>
      <ol className="divide-y rounded-xl border bg-card text-sm shadow-sm">
        {events.map((event, index) => (
          <li
            className="flex flex-wrap justify-between gap-2 p-4 wrap-anywhere"
            key={index}
          >
            <span>
              {labels[event.action] ?? event.action} · {event.actor}
            </span>
            <time
              className="text-muted-foreground"
              dateTime={event.time.toISOString()}
            >
              {formatMemoDate(event.time)}{" "}
              {event.time.toLocaleTimeString("th-TH", {
                timeZone: "Asia/Bangkok",
              })}
            </time>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function MemoPage(props: Props) {
  return (
    <Suspense fallback={<ListLoading label="กำลังเปิดเอกสาร…" />}>
      <Detail {...props} />
    </Suspense>
  );
}
