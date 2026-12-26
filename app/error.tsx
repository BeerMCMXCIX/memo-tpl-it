"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="m-auto space-y-4 p-8 text-center">
      <h1 className="text-lg font-semibold">ไม่สามารถโหลดข้อมูลได้</h1>
      <p className="text-sm text-muted-foreground">
        กรุณาลองอีกครั้ง หรือติดต่อผู้ดูแลระบบ
      </p>
      <Button onClick={retry}>ลองอีกครั้ง</Button>
    </div>
  );
}
