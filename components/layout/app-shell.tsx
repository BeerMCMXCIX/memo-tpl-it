import type { PublicUser } from "@/db/schema";
import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";

export function AppShell({
  user,
  children,
}: {
  user: PublicUser;
  children: ReactNode;
}) {
  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-background focus:p-3"
      >
        ข้ามไปเนื้อหา
      </a>
      <AppSidebar user={user} />
      <SidebarInset>
        <AppHeader user={user} />
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-5 outline-none sm:p-8"
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
