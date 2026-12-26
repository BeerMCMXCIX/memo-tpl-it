"use client";

import { Button } from "@/components/ui/button";

export default function ListError({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xl border bg-card px-5 py-12 text-center shadow-sm"
    >
      <h2 className="font-semibold">โหลดข้อมูลไม่สำเร็จ</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        กรุณาลองอีกครั้ง หรือติดต่อผู้ดูแลระบบหากยังพบปัญหา
      </p>
      <Button className="mt-4" variant="outline" onClick={() => retry()}>
        ลองอีกครั้ง
      </Button>
    </div>
  );
}
