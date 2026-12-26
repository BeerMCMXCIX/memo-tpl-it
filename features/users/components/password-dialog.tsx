"use client";

import { useId, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Dialog } from "radix-ui";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  passwordMin,
  passwordMax,
  passwordRange,
} from "@/lib/password-policy.mjs";
import { Input } from "@/components/ui/input";
import type { PublicUser } from "@/db/schema";
import { changePassword } from "../actions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: PublicUser;
  self: boolean;
};

function PasswordField({
  name,
  label,
}: {
  name: "currentPassword" | "newPassword" | "confirmPassword";
  label: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const current = name === "currentPassword";
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="grid gap-2">
      <label htmlFor={id}>
        {label}
        {name === "newPassword" &&
          ` (${passwordRange} ตัวอักษร ห้ามใช้อักษรไทย)`}
      </label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
          minLength={current ? undefined : passwordMin}
          maxLength={current ? 128 : passwordMax}
          required
          className="pr-10"
        />
        <button
          type="button"
          aria-label={`${visible ? "ซ่อน" : "แสดง"}${label}`}
          aria-controls={id}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-teal-600"
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function PasswordDialog({ open, onOpenChange, target, self }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await changePassword({
        ...Object.fromEntries(data),
        targetId: target.id,
      });
      if ("error" in result) return setError(result.error);
      if (result.signedOut) {
        window.location.replace("/login");
        return;
      }
      onOpenChange(false);
      toast.success("ตั้งรหัสผ่านใหม่แล้ว");
    } catch {
      setError("ติดต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!pending) {
          setError("");
          onOpenChange(value);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90svh] w-[min(92vw,28rem)] -translate-1/2 overflow-auto rounded-xl bg-background p-6 shadow-xl">
          <Dialog.Title className="text-lg font-semibold">
            {self ? "เปลี่ยนรหัสผ่าน" : "รีเซ็ตรหัสผ่าน"}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-muted-foreground">
            บัญชี {target.username}{" "}
            จะออกจากระบบทุกอุปกรณ์เมื่อเปลี่ยนรหัสผ่านสำเร็จ
          </Dialog.Description>
          <form
            method="post"
            onSubmit={submit}
            className="mt-5 space-y-4 text-sm"
          >
            <PasswordField
              name="currentPassword"
              label="รหัสผ่านปัจจุบันของคุณ"
            />
            <PasswordField name="newPassword" label="รหัสผ่านใหม่" />
            <PasswordField name="confirmPassword" label="ยืนยันรหัสผ่านใหม่" />
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline" disabled={pending}>
                  ยกเลิก
                </Button>
              </Dialog.Close>
              <Button type="submit" disabled={pending}>
                {pending ? "กำลังบันทึก…" : "ยืนยัน"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
