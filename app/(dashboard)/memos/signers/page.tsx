import { EmptyState } from "@/components/feedback/empty-state";
import { ListLoading } from "@/components/feedback/list-loading";
import { Suspense } from "react";
import { SignerManagerDialog } from "@/features/memos/components/signer-manager-dialog";
import { listMemoSigners } from "@/features/memos/signer-queries";

export const metadata = { title: "ผู้ลงนาม" };

async function SignerDirectory() {
  const signers = await listMemoSigners();
  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">ผู้ลงนาม</h1>
        <SignerManagerDialog signers={signers} disabled={false} />
      </div>
      <p className="text-sm text-muted-foreground">
        เลือกและจัดลำดับผู้ลงนามในหน้าสร้าง Memo
        การแก้ไขรายชื่อกลางจะไม่เปลี่ยนชื่อในเอกสารเดิม
      </p>
      {signers.length ? (
        <ul className="divide-y rounded-xl border bg-card shadow-sm">
          {signers.map((signer) => (
            <li
              key={signer.id}
              className="grid gap-1 p-4 text-sm wrap-anywhere sm:grid-cols-2"
            >
              <span className="font-medium">{signer.name}</span>
              <span className="text-muted-foreground">{signer.position}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="ยังไม่มีผู้ลงนาม"
          description="กดจัดการผู้ลงนามเพื่อเพิ่มรายชื่อและตำแหน่ง"
        />
      )}
    </section>
  );
}

export default function SignersPage() {
  return (
    <Suspense fallback={<ListLoading label="กำลังโหลดรายชื่อ…" />}>
      <SignerDirectory />
    </Suspense>
  );
}
