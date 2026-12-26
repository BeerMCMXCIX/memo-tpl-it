"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Files } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import type { PublicUser } from "@/db/schema";
import { activeItem, navigationFor } from "@/config/navigation";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

export function AppSidebar({ user }: { user: PublicUser }) {
  const navigation = navigationFor(user.role);
  const pathname = usePathname();
  const selected = activeItem(navigation, pathname);
  const groups = Array.from(new Set(navigation.map((item) => item.group)));
  const { setMobileOpen } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex min-h-14 items-center gap-3 px-2 group-data-[collapsed=true]/sidebar:justify-center">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-700 text-white">
            <Files aria-hidden="true" className="size-5" />
          </span>
          <div className="group-data-[collapsed=true]/sidebar:sr-only">
            <p className="text-sm font-semibold">{site.shortName}</p>
            <p className="text-xs text-muted-foreground">Management System</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="เมนูหลัก" className="space-y-4 pb-3">
          {groups.map((group) => (
            <section key={group} aria-label={group} className="space-y-1">
              <h2 className="px-3 py-1 text-xs font-medium text-muted-foreground group-data-[collapsed=true]/sidebar:sr-only">
                {group}
              </h2>
              {navigation
                .filter((item) => item.group === group)
                .map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    title={label}
                    aria-current={
                      selected?.href === href
                        ? pathname === href
                          ? "page"
                          : "location"
                        : undefined
                    }
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-teal-700 group-data-[collapsed=true]/sidebar:justify-center",
                      selected?.href === href &&
                        "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0",
                        selected?.href === href && "text-teal-700",
                      )}
                    />
                    <span className="group-data-[collapsed=true]/sidebar:sr-only">
                      {label}
                    </span>
                  </Link>
                ))}
            </section>
          ))}
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
