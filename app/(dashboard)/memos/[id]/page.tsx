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
import { getMemo } from "@/features/memos/queries";
import { formatMemoDate } from "@/features/memos/types";

type Props = { params: Promise<{ id: string }> };
async function Detail({ params }: Props) {
  const { actor, memo } = await getMemo((await params).id);
  const path = `/memos/${memo.id}`;
  const actions: ("issue" | "cancel" | "delete")[] = [];
  if (canIssueMemo(actor, memo)) actions.push("issue");
  if (canCancelMemo(actor, memo)) actions.push("cancel");
  if (canDeleteMemo(actor, memo)) actions.push("delete");
  return (
    <section className="mx-auto min-w-0 max-w-7xl space-y-5">
      <Link href="/memos" className="text-sm text-teal-700">
        ← เอกสาร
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
            <Link href={`${path}/edit`}>
              {memo.status === "ISSUED" ? "แก้ไขเอกสาร" : "แก้ไขร่าง"}
            </Link>
          </Button>
        )}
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
        <Button asChild className="ml-auto bg-black text-white hover:bg-neutral-800">
          <Link href={`${path}/print`} target="_blank" prefetch={false}>
            พิมพ์ / บันทึก PDF
          </Link>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground lg:hidden">
        เลื่อนภายในตัวอย่างเพื่อดูกระดาษ A4 ทั้งหน้า
      </p>
      <iframe
        title="ตัวอย่างเอกสาร A4"
        className="h-[75svh] w-full rounded-xl border"
        src={`${path}/print?preview=1&revision=${memo.revision}`}
      />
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
