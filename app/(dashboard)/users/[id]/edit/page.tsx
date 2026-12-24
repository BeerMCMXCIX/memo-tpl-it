import { requireRole } from "@/features/auth/session";
import { UserForm } from "@/features/users/components/user-form";
import { getUserForEdit } from "@/features/users/queries";

export const metadata = { title: "แก้ไขผู้ใช้" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireRole(["ADMIN"]);
  const user = await getUserForEdit((await params).id);
  return <UserForm key={user.id} user={user} self={user.id === actor.id} />;
}
