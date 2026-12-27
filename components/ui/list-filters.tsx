"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import Form from "next/form";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  path: string;
  resetHref?: string;
  search: string;
  placeholder: string;
  activeCount: number;
  showApplyButton?: boolean;
  children: ReactNode;
};

export function ListFilters({
  path,
  resetHref = path,
  search,
  placeholder,
  activeCount,
  showApplyButton = true,
  children,
}: Props) {
  return (
    <Form
      action={path}
      role="search"
      className="rounded-xl border bg-card p-4 text-sm shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 grow basis-full sm:basis-48">
          <span className="sr-only">{placeholder}</span>
          <Search
            aria-hidden="true"
            className="absolute top-3 left-3 size-4 text-muted-foreground"
          />
          <Input
            name="q"
            type="search"
            defaultValue={search}
            placeholder={placeholder}
            maxLength={200}
            className="h-10 pl-9"
          />
        </label>
        <Button
          type="submit"
          className="h-10 grow bg-teal-700 text-white hover:bg-teal-800 sm:grow-0"
        >
          ค้นหา
        </Button>
        <Button variant="outline" asChild className="h-10 grow sm:grow-0">
          <Link
            href={resetHref}
            onClick={(event) => event.currentTarget.closest("form")?.reset()}
          >
            ล้างตัวกรอง
          </Link>
        </Button>
      </div>
      <details open={activeCount > 0} className="group mt-3 border-t pt-2">
        <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-md font-medium text-teal-700 focus-visible:outline-2">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          ตัวกรองเพิ่มเติม{" "}
          {activeCount > 0 && (
            <span className="rounded-full bg-teal-50 px-2 text-xs">
              {activeCount}
            </span>
          )}
          <span className="ml-auto text-xs text-muted-foreground group-open:hidden">
            แสดง
          </span>
          <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">
            ซ่อน
          </span>
        </summary>
        <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3 [&_input:not([type=checkbox])]:h-10 [&_label]:min-w-0 [&_select]:h-10">
          {children}
        </div>
        {showApplyButton && (
          <Button
            type="submit"
            className="mt-4 h-10 w-full sm:w-auto"
            variant="outline"
          >
            ใช้ตัวกรอง
          </Button>
        )}
      </details>
    </Form>
  );
}
