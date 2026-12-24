import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto my-10 w-full max-w-xl px-4">
      <EmptyState title="ไม่พบบัญชีผู้ใช้" description="บัญชีนี้อาจไม่มีอยู่ในระบบแล้ว">
        <Button asChild><Link href="/users">กลับไปที่ผู้ใช้งาน</Link></Button>
      </EmptyState>
    </div>
  );
}
