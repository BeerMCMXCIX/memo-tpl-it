"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "@/features/auth/components/account-menu";
import { ChevronRight } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import type { PublicUser } from "@/db/schema";
import { activeItem, detailLabel, navigationFor } from "@/config/navigation";

export function AppHeader({ user }: { user: PublicUser }) {
  const navigation = navigationFor(user.role);
  const pathname = usePathname();
  const current = activeItem(navigation, pathname);
  const detail = detailLabel(pathname);

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-3 sm:gap-3 sm:px-6">
      <SidebarTrigger />
      <span aria-hidden="true" className="h-4 w-px bg-border" />
      {current && (
        <nav
          aria-label="เส้นทางปัจจุบัน"
          className="flex min-w-0 items-center gap-2 text-sm"
        >
          {current.group !== current.label && (
            <>
              <span className="hidden shrink-0 text-muted-foreground lg:inline">
                {current.group}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="hidden size-3 shrink-0 text-muted-foreground lg:block"
              />
            </>
          )}
          {detail && (
            <>
              <Link
                href={current.href}
                className="hidden shrink-0 text-muted-foreground hover:text-teal-700 sm:inline"
              >
                {current.label}
              </Link>
              <ChevronRight
                aria-hidden="true"
                className="hidden size-3 shrink-0 text-muted-foreground sm:block"
              />
            </>
          )}
          <span aria-current="page" className="truncate font-medium">
            {detail ?? current.label}
          </span>
        </nav>
      )}
      <AccountMenu user={user} />
    </header>
  );
}
