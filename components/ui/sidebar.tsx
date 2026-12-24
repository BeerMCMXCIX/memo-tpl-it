"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Dialog } from "radix-ui";
import { PanelLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SidebarContextValue = {
  collapsed: boolean;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggle: () => void;
  mobileTriggerRef: RefObject<HTMLButtonElement | null>;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("Sidebar must be inside SidebarProvider");
  return context;
}

// Adapted composition for the project's Radix UI stack; no Base UI dependency.
export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  function toggle() {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setCollapsed((value) => !value);
    } else {
      setMobileOpen((value) => !value);
    }
  }

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const onResize = () => {
      if (media.matches) setMobileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest("input, textarea, select"))
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        if (media.matches) setCollapsed((value) => !value);
        else setMobileOpen((value) => !value);
      }
    };
    media.addEventListener("change", onResize);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      media.removeEventListener("change", onResize);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <SidebarContext.Provider
      value={{ collapsed, mobileOpen, setMobileOpen, toggle, mobileTriggerRef }}
    >
      <div
        lang="th"
        className="flex min-h-svh w-full bg-sidebar text-sidebar-foreground"
        style={{ fontFamily: "var(--font-geist-sans), Arial, sans-serif" }}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({ children }: { children: ReactNode }) {
  const { collapsed, mobileOpen, setMobileOpen, mobileTriggerRef } =
    useSidebar();
  return (
    <>
      <aside
        id="desktop-sidebar"
        data-collapsed={collapsed}
        className={cn(
          "group/sidebar sticky top-0 hidden h-svh shrink-0 flex-col border-r border-sidebar-border p-3 transition-[width] duration-200 motion-reduce:transition-none md:flex",
          collapsed ? "w-20" : "w-64",
        )}
        aria-label="เมนูหลัก"
      >
        {children}
      </aside>
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Dialog.Content
            id="mobile-sidebar"
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              mobileTriggerRef.current?.focus();
            }}
            className="group/sidebar fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-sidebar p-3 text-sidebar-foreground shadow-xl outline-none"
            style={{ fontFamily: "var(--font-geist-sans), Arial, sans-serif" }}
          >
            <Dialog.Title className="sr-only">เมนู IT Memo</Dialog.Title>
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-3 top-3"
                aria-label="ปิดเมนู"
              >
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export function SidebarTrigger() {
  const { collapsed, mobileOpen, toggle, mobileTriggerRef } = useSidebar();
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggle}
        className="hidden md:inline-flex"
        aria-label={collapsed ? "ขยายแถบเมนู" : "ย่อแถบเมนู"}
        aria-expanded={!collapsed}
        aria-controls="desktop-sidebar"
        title="เปิด/ปิดเมนู (Ctrl+B)"
      >
        <PanelLeft aria-hidden="true" />
      </Button>
      <Button
        ref={mobileTriggerRef}
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggle}
        className="md:hidden"
        aria-label="เปิดเมนู"
        aria-expanded={mobileOpen}
        aria-controls={mobileOpen ? "mobile-sidebar" : undefined}
      >
        <PanelLeft aria-hidden="true" />
      </Button>
    </>
  );
}

export function SidebarHeader({ children }: { children: ReactNode }) {
  return <div className="mb-6 shrink-0">{children}</div>;
}

export function SidebarContent({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
      {children}
    </div>
  );
}

export function SidebarFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 shrink-0 border-t border-sidebar-border pt-3">
      {children}
    </div>
  );
}

export function SidebarInset({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-background md:m-3 md:ml-0 md:rounded-2xl md:border md:border-border md:shadow-sm">
      {children}
    </div>
  );
}
