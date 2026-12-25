import { Suspense } from "react";
import { ListLoading } from "@/components/feedback/list-loading";
import { requireRole } from "@/features/auth/session";
import { UserForm } from "@/features/users/components/user-form";

export const metadata = { title: "เพิ่มผู้ใช้" };

async function NewUserForm() {
  await requireRole(["ADMIN"]);
  return <UserForm />;
}

export default function NewUserPage() {
  return (
    <Suspense fallback={<ListLoading label="กำลังเตรียมแบบฟอร์มเพิ่มผู้ใช้…" />}>
      <NewUserForm />
    </Suspense>
  );
}
