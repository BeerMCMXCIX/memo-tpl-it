import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto my-10 w-full max-w-xl px-4">
      <EmptyState
        title="ไม่พบหน้าที่ต้องการ"
        description="ตรวจสอบที่อยู่หรือลองเปิดจากเมนูหลักอีกครั้ง"
      >
        <Button asChild>
          <Link href="/dashboard">กลับ Dashboard</Link>
        </Button>
      </EmptyState>
    </div>
  );
}
