import Link from "next/link";
import { Suspense } from "react";
import { Pencil, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { ListLoading } from "@/components/feedback/list-loading";
import { listUsers } from "@/features/users/queries";

export const metadata = { title: "ผู้ใช้งาน" };

async function Directory() {
  const users = await listUsers();
  const active = users.filter((user) => user.isActive).length;
  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">ผู้ใช้งาน</h1>
          <p className="mt-1 text-sm text-muted-foreground">เปิดใช้งาน {active} จาก {users.length} บัญชี</p>
        </div>
        <Button asChild className="h-10 bg-teal-700 text-white hover:bg-teal-800">
          <Link href="/users/new"><UserPlus /> เพิ่มผู้ใช้</Link>
        </Button>
      </div>
      {!users.length ? (
        <EmptyState title="ยังไม่มีบัญชีผู้ใช้" description="กดเพิ่มผู้ใช้เพื่อสร้างบัญชีสำหรับทีม IT" />
      ) : (
        <div className="rounded-xl border bg-card text-sm shadow-sm">
          <div aria-hidden="true" className="hidden grid-cols-[1fr_6rem_8rem_6rem] gap-3 rounded-t-xl border-b bg-muted/50 px-5 py-3 text-muted-foreground lg:grid">
            <span>ชื่อและบัญชีผู้ใช้</span><span>สิทธิ์</span><span>สถานะ</span><span className="text-right">จัดการ</span>
          </div>
          <ul className="divide-y">
            {users.map((user) => (
              <li key={user.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted/30 sm:px-5 lg:grid-cols-[minmax(0,1fr)_6rem_8rem_6rem]">
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-medium">{user.fullName}</p>
                  <p className="text-muted-foreground">{user.username}</p>
                </div>
                <span className="row-start-2 text-xs font-medium lg:row-start-auto lg:text-sm">
                  <span className="sr-only">สิทธิ์ </span>{user.role}
                </span>
                <span className={`row-start-2 w-fit rounded-full px-2 py-1 text-xs font-medium lg:row-start-auto ${user.isActive ? "bg-teal-50 text-teal-800" : "bg-muted text-muted-foreground"}`}>
                  {user.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                </span>
                <Button asChild variant="outline" className="col-start-2 row-start-1 h-10 justify-self-end lg:col-start-auto lg:row-start-auto">
                  <Link href={`/users/${user.id}/edit`} aria-label={`แก้ไขบัญชี ${user.username}`}>
                    <Pencil /> แก้ไข
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function UsersPage() {
  return <Suspense fallback={<ListLoading label="กำลังโหลดผู้ใช้…" />}><Directory /></Suspense>;
}
