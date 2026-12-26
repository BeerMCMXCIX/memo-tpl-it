import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto my-10 w-full max-w-xl px-4">
      <EmptyState
        title="ไม่พบเอกสาร"
        description="เอกสารอาจถูกลบ หรือคุณไม่มีสิทธิ์เปิดรายการนี้"
      >
        <Button asChild>
          <Link href="/memos">กลับไปที่จัดการเอกสาร</Link>
        </Button>
      </EmptyState>
    </div>
  );
}
