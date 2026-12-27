import { Suspense } from "react";
import { redirect } from "next/navigation";
import { NewMemoForm } from "@/features/memos/components/new-memo-form";
import { canEditMemo } from "@/features/memos/permissions";
import { getMemo } from "@/features/memos/queries";
import { listMemoSigners } from "@/features/memos/signer-queries";

type Props = { params: Promise<{ id: string }> };

async function EditMemo({ params }: Props) {
  const { actor, memo } = await getMemo((await params).id);
  if (!canEditMemo(actor, memo)) redirect(`/memos/${memo.id}`);
  const { id, revision, subject, recipient, signatures, content } = memo;
  const signers = await listMemoSigners();
  const issuance = memo.status === "ISSUED" && memo.documentNumber && memo.issuedAt
    ? { documentNumber: memo.documentNumber, issuedAt: memo.issuedAt }
    : undefined;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        {issuance ? "แก้ไขเอกสารที่ออกเลขแล้ว" : "แก้ไขฉบับร่าง"}
      </h1>
      <NewMemoForm
        key={`${id}-${revision}`}
        signers={signers}
        preparedByName={memo.preparedByName}
        initial={{ id, revision, subject, recipient, signatures, content, issuance }}
      />
    </div>
  );
}

export default function EditPage(props: Props) {
  return (
    <Suspense fallback={<p role="status">กำลังโหลดเอกสาร…</p>}>
      <EditMemo {...props} />
    </Suspense>
  );
}
