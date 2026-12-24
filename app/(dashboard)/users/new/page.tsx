import { requireRole } from "@/features/auth/session";
import { UserForm } from "@/features/users/components/user-form";

export const metadata = { title: "เพิ่มผู้ใช้" };

export default async function NewUserPage() {
  await requireRole(["ADMIN"]);
  return <UserForm />;
}
