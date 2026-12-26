import { Suspense } from "react";
import { requireRole } from "@/features/auth/session";
import { getMemo } from "@/features/memos/queries";
import { listMemoSigners } from "@/features/memos/signer-queries";
import { NewMemoForm } from "@/features/memos/components/new-memo-form";

type Props = { searchParams: Promise<{ copy?: string }> };

async function NewMemo({ searchParams }: Props) {
  const user = await requireRole(["IT", "ADMIN"]);
  const { copy } = await searchParams;
  const source = copy ? (await getMemo(copy)).memo : null;
  const signers = await listMemoSigners();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        {source ? "สร้างฉบับใหม่จากเอกสารเดิม" : "สร้าง Memo"}
      </h1>
      <NewMemoForm
        key={source?.id ?? "new"}
        signers={signers}
        preparedByName={user.fullName}
        initial={
          source
            ? {
                id: "",
                revision: 0,
                subject: source.subject,
                recipient: source.recipient,
                signatures: source.signatures,
                content: source.content,
              }
            : undefined
        }
      />
    </div>
  );
}

export default function NewMemoPage(props: Props) {
  return (
    <Suspense fallback={<p role="status">กำลังเตรียมเอกสาร…</p>}>
      <NewMemo {...props} />
    </Suspense>
  );
}
