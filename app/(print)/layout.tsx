import type { ReactNode } from "react";

// Layout สำหรับหน้าเอกสาร ไม่มี sidebar เพื่อให้พิมพ์ได้สะอาด
export default function PrintLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="th" className="min-h-full bg-slate-100 print:bg-white">
      {children}
    </div>
  );
}
