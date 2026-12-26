"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { z } from "zod";
import {
  passwordMin,
  passwordMax,
  passwordRange,
} from "@/lib/password-policy.mjs";
import { Input } from "@/components/ui/input";
import type { PublicUser } from "@/db/schema";
import { saveUser } from "../actions";
import { userSchema } from "../validation";
import { PasswordDialog } from "./password-dialog";

type Props = { user?: PublicUser; self?: boolean };

export function UserForm({ user, self = false }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  type Values = z.infer<typeof userSchema>;
  const [confirmation, setConfirmation] = useState<Values | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const parsed = userSchema.safeParse({
      id: user?.id ?? null,
      fullName: form.get("fullName"),
      username: form.get("username"),
      password: form.get("password") ?? "",
      role: self ? "ADMIN" : form.get("role"),
      isActive: self || form.has("active"),
    });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError("");
    if (
      user &&
      (user.role !== parsed.data.role ||
        (user.isActive && !parsed.data.isActive))
    ) {
      setConfirmation(parsed.data);
      return;
    }
    void persist(parsed.data);
  }

  async function persist(values: Values) {
    setConfirmation(null);
    setPending(true);
    try {
      const result = await saveUser(values);
      if ("error" in result) return setError(result.error);

      formRef.current?.reset();
      toast.success(user ? "บันทึกข้อมูลแล้ว" : "สร้างบัญชีแล้ว");
      router.replace("/users");
      router.refresh();
    } catch {
      setError("ติดต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="max-w-xl space-y-5">
      <Link href="/users" className="text-sm text-teal-700 hover:underline">
        ← ผู้ใช้งาน
      </Link>
      <h1 className="text-2xl font-semibold">
        {user ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้"}
      </h1>
      <form
        ref={formRef}
        method="post"
        className="rounded-xl border bg-card p-5 text-sm shadow-sm sm:p-7"
        aria-busy={pending}
        onSubmit={submit}
      >
        <fieldset
          disabled={pending}
          className="min-w-0 space-y-5 [&_input:not([type=checkbox])]:h-10"
        >
          <label className="grid gap-2">
            ชื่อและนามสกุล
            <Input
              name="fullName"
              defaultValue={user?.fullName}
              required
              maxLength={100}
            />
          </label>
          <label className="grid gap-2">
            ชื่อผู้ใช้
            <Input
              name="username"
              defaultValue={user?.username}
              autoCapitalize="none"
              required
              maxLength={50}
            />
          </label>
          {!user && (
            <label className="grid gap-2">
              รหัสผ่าน ({passwordRange} ตัวอักษร ห้ามใช้อักษรไทย)
              <Input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={passwordMin}
                maxLength={passwordMax}
              />
            </label>
          )}
          <label className="grid gap-2">
            สิทธิ์การใช้งาน
            <select
              name="role"
              className="h-10 rounded-lg border bg-background px-2 disabled:opacity-60"
              defaultValue={user?.role ?? "IT"}
              disabled={self}
            >
              <option value="IT">IT</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="active"
              className="size-4 accent-teal-700"
              defaultChecked={user?.isActive ?? true}
              disabled={self}
            />
            เปิดใช้งานบัญชี
          </label>
          {user && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(true)}
            >
              {self ? "เปลี่ยนรหัสผ่าน" : "รีเซ็ตรหัสผ่าน"}
            </Button>
          )}
          {self && (
            <p className="text-sm text-muted-foreground">
              คุณเปลี่ยนสิทธิ์หรือปิดบัญชีของตัวเองไม่ได้
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t pt-5">
            {!pending && (
              <Button asChild variant="outline">
                <Link href="/users">ยกเลิก</Link>
              </Button>
            )}
            <Button
              type="submit"
              disabled={pending}
              className="bg-teal-700 text-white hover:bg-teal-800"
            >
              {pending ? "กำลังบันทึก…" : "บันทึก"}
            </Button>
          </div>
        </fieldset>
      </form>
      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmation(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการเปลี่ยนแปลงบัญชี</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              บัญชี {user?.username} จะออกจากระบบทุกอุปกรณ์เมื่อบันทึก
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirmation && user && (
            <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
              {user.role !== confirmation.role && (
                <p>
                  สิทธิ์ {user.role} → {confirmation.role}
                </p>
              )}
              {user.isActive !== confirmation.isActive && (
                <p>
                  {confirmation.isActive ? "เปิดใช้งานบัญชี" : "ปิดใช้งานบัญชี"}
                </p>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>กลับไปแก้ไข</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmation) void persist(confirmation);
              }}
            >
              ยืนยันบันทึก
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {user && (
        <PasswordDialog
          open={open}
          onOpenChange={setOpen}
          target={user}
          self={self}
        />
      )}
    </section>
  );
}
