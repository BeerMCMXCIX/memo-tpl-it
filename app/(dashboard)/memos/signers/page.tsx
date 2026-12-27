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
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <table aria-label="รายชื่อผู้ลงนาม" className="w-full table-fixed text-left text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                  ชื่อ-นามสกุล
                </th>
                <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                  ตำแหน่ง
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {signers.map((signer) => (
                <tr key={signer.id} className="align-top wrap-anywhere">
                  <td className="px-3 py-4 font-medium sm:px-4">{signer.name}</td>
                  <td className="px-3 py-4 text-muted-foreground sm:px-4">
                    {signer.position}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
