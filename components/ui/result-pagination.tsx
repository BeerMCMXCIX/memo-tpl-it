import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { path: string; query: string; page: number; pages: number };

export function ResultPagination({ path, query, page, pages }: Props) {
  if (pages <= 1) return null;
  function href(n: number) {
    const params = new URLSearchParams(query);
    params.set("page", String(n));
    return `${path}?${params}`;
  }
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from(
    { length: Math.min(5, pages) },
    (_, i) => start + i,
  );
  return (
    <nav
      aria-label="หน้าผลลัพธ์"
      className="flex flex-wrap items-center justify-between gap-2 text-sm"
    >
      <span className="text-muted-foreground" role="status">
        หน้า {page} จาก {pages}
      </span>
      <div className="flex items-center gap-1">
        {page > 1 && (
          <Button asChild variant="outline" className="size-10 p-0">
            <Link href={href(page - 1)} aria-label="หน้าก่อนหน้า">
              <ChevronLeft />
            </Link>
          </Button>
        )}
        {numbers.map((n) => (
          <Button
            key={n}
            asChild
            variant={n === page ? "default" : "ghost"}
            className="hidden min-h-10 min-w-10 sm:inline-flex"
          >
            <Link
              href={href(n)}
              aria-label={`หน้า ${n}`}
              aria-current={page === n ? "page" : undefined}
            >
              {n}
            </Link>
          </Button>
        ))}
        {page < pages && (
          <Button asChild variant="outline" className="size-10 p-0">
            <Link href={href(page + 1)} aria-label="หน้าถัดไป">
              <ChevronRight />
            </Link>
          </Button>
        )}
      </div>
    </nav>
  );
}
