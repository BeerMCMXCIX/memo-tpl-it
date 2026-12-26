import { ListLoading } from "@/components/feedback/list-loading";
import { Suspense } from "react";
import { AuditLogList } from "@/features/audit-logs/components/audit-log-list";
import type { AuditParams } from "@/features/audit-logs/queries";

export const metadata = { title: "ประวัติการดำเนินการ" };

export default function AuditPage(props: {
  searchParams: Promise<AuditParams>;
}) {
  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">ประวัติการดำเนินการ</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          เลือกเหตุการณ์เพื่อดูรายละเอียดและข้อมูลที่เปลี่ยนแปลง
        </p>
      </header>
      <Suspense fallback={<ListLoading label="กำลังโหลดประวัติ…" />}>
        <AuditLogList {...props} />
      </Suspense>
    </section>
  );
}
