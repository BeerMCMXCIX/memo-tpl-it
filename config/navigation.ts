import {
  LayoutDashboard,
  UsersRound,
  ContactRound,
  ScrollText,
  Files,
} from "lucide-react";
import type { UserRole } from "@/db/schema";
import { canManageUsers } from "@/features/users/permissions";
import { canManageMemos } from "@/features/memos/permissions";

export function navigationFor(role: UserRole) {
  const items = [
    {
      href: "/dashboard",
      label: "Dashboard",
      group: "ภาพรวม",
      icon: LayoutDashboard,
    },
  ];
  if (canManageMemos(role)) {
    items.push(
      { href: "/memos", label: "เอกสาร", group: "เอกสาร", icon: Files },
      {
        href: "/memos/signers",
        label: "ผู้ลงนาม",
        group: "เอกสาร",
        icon: ContactRound,
      },
    );
  }
  if (canManageUsers(role))
    items.push({
      href: "/users",
      label: "ผู้ใช้งาน",
      group: "ผู้ดูแลระบบ",
      icon: UsersRound,
    });
  if (role === "ADMIN")
    items.push({
      href: "/audit-logs",
      label: "ประวัติการดำเนินการ",
      group: "ผู้ดูแลระบบ",
      icon: ScrollText,
    });
  return items;
}

// Resolve the most specific menu entry before its parent.
export function activeItem(
  items: ReturnType<typeof navigationFor>,
  pathname: string,
) {
  return (
    items.find(({ href }) => href === pathname) ??
    items.find(({ href }) => pathname.startsWith(`${href}/`))
  );
}

export function detailLabel(pathname: string) {
  if (pathname === "/memos/new") return "สร้าง Memo";
  if (pathname === "/users/new") return "เพิ่มผู้ใช้";
  if (pathname.startsWith("/users/") && pathname.endsWith("/edit"))
    return "แก้ไขผู้ใช้";
  if (pathname.startsWith("/memos/") && pathname.endsWith("/edit"))
    return "แก้ไขฉบับร่าง";
  if (/^\/memos\/[a-f0-9-]{36}$/i.test(pathname)) return "รายละเอียดเอกสาร";
  return null;
}
