"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Popover } from "radix-ui";
import { ChevronDown, KeyRound, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicUser } from "@/db/schema";
import { PasswordDialog } from "@/features/users/components/password-dialog";
import { logout } from "../actions";

function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="ghost"
      disabled={pending}
      className="w-full justify-start text-red-700"
    >
      <LogOut /> {pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
    </Button>
  );
}

export function AccountMenu({ user }: { user: PublicUser }) {
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <div className="ml-auto shrink-0">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button variant="ghost" aria-label="เมนูบัญชีของฉัน">
            <UserRound />
            <span className="hidden max-w-32 truncate sm:inline xl:max-w-44">
              {user.fullName}
            </span>
            <ChevronDown />
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            aria-label="บัญชีของฉัน"
            className="z-50 w-64 max-w-[92vw] rounded-xl border bg-popover p-2 shadow-lg"
          >
            <div className="mb-2 border-b px-3 py-2 text-sm">
              <p className="truncate font-medium">{user.fullName}</p>
              <p className="truncate text-muted-foreground">
                {user.username} · {user.role}
              </p>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => {
                setOpen(false);
                setPasswordOpen(true);
              }}
            >
              <KeyRound /> เปลี่ยนรหัสผ่าน
            </Button>
            <form action={logout}>
              <LogoutButton />
            </form>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <PasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        target={user}
        self
      />
    </div>
  );
}
