import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Files } from "lucide-react";
import { site } from "@/config/site";
import { getCurrentUser } from "@/features/auth/session";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata = { title: "เข้าสู่ระบบ" };

async function LoginPanel() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-9">
      <div className="mb-8 flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-teal-700 text-white">
          <Files aria-hidden="true" />
        </span>
        <div>
          <p className="font-semibold">{site.name}</p>
          <p className="text-sm text-muted-foreground">แผนกเทคโนโลยีสารสนเทศ</p>
        </div>
      </div>
      <h1 className="mb-6 text-2xl font-semibold">เข้าสู่ระบบ</h1>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        หากลืมรหัสผ่าน กรุณาติดต่อผู้ดูแลระบบ
      </p>
    </section>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-slate-50 p-5">
      <Suspense fallback={<p role="status">กำลังตรวจสอบบัญชี…</p>}>
        <LoginPanel />
      </Suspense>
    </main>
  );
}
