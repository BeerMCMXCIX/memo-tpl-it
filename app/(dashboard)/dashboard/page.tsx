import { Suspense } from "react";
import { DashboardContent } from "@/features/dashboard/components/dashboard-content";

export const metadata = { title: "Dashboard" };

export default function DashboardPage(props: {
  searchParams: Promise<{ year?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="mx-auto max-w-7xl space-y-6 motion-safe:animate-pulse"
        >
          <span className="sr-only">กำลังโหลดภาพรวมเอกสาร…</span>
          <div className="h-20 rounded-xl bg-muted" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {[1, 2, 3, 4, 5].map((id) => (
              <div key={id} className="h-32 rounded-xl bg-muted" />
            ))}
          </div>
          <div className="h-80 rounded-xl bg-muted" />
        </div>
      }
    >
      <DashboardContent {...props} />
    </Suspense>
  );
}
