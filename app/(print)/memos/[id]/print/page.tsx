import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { memoDocuments } from "@/db/schema";
import { requireRole } from "@/features/auth/session";
import { canPrintMemo } from "@/features/memos/permissions";
import { MemoDocument } from "@/features/memos/components/memo-document";
import { MemoPrintButton } from "@/features/memos/components/memo-print-button";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string; revision?: string }>;
};

async function PrintMemo({ params, searchParams }: Props) {
  const actor = await requireRole(["ADMIN", "IT"]);
  const { id } = await params;
  const { preview, revision } = await searchParams;
  const embedded = preview === "1";
  if (!z.uuid().safeParse(id).success) notFound();
  const [memo] = await db
    .select()
    .from(memoDocuments)
    .where(eq(memoDocuments.id, id))
    .limit(1);
  if (!memo || !canPrintMemo(actor, memo)) notFound();
  if (embedded && revision !== String(memo.revision))
    return (
      <p role="alert" className="p-6">
        เอกสารเปลี่ยนแปลงแล้ว กรุณาโหลดหน้ารายละเอียดใหม่
      </p>
    );
  return (
    <>
      {!embedded && (
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-4 p-4 print:hidden">
          <Link href={`/memos/${id}`} className="text-sm text-teal-700">
            ← กลับเอกสาร
          </Link>
          <MemoPrintButton
            reference={{ id: memo.id, revision: memo.revision }}
          />
        </div>
      )}
      {memo.status === "CANCELLED" && (
        <div className="fixed inset-0 z-10 grid place-items-center pointer-events-none">
          <strong className="-rotate-45 text-6xl text-red-700/60">
            ยกเลิกเอกสาร
          </strong>
        </div>
      )}
      <MemoDocument memo={memo} />
    </>
  );
}

export default function MemoPrintPage(props: Props) {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-8">
          กำลังเตรียมเอกสาร…
        </p>
      }
    >
      <PrintMemo {...props} />
    </Suspense>
  );
}
