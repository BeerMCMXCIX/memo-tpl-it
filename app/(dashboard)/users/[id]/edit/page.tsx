import { Suspense } from "react";
import { ListLoading } from "@/components/feedback/list-loading";
import { requireRole } from "@/features/auth/session";
import { UserForm } from "@/features/users/components/user-form";
import { getUserForEdit } from "@/features/users/queries";

export const metadata = { title: "แก้ไขผู้ใช้" };

type Props = { params: Promise<{ id: string }> };

async function EditUserForm({ params }: Props) {
  const actor = await requireRole(["ADMIN"]);
  const user = await getUserForEdit((await params).id);
  return <UserForm key={user.id} user={user} self={user.id === actor.id} />;
}

export default function EditUserPage({ params }: Props) {
  return (
    <Suspense fallback={<ListLoading label="กำลังโหลดข้อมูลผู้ใช้…" />}>
      <EditUserForm params={params} />
    </Suspense>
  );
}
