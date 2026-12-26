export function ListLoading({
  label = "กำลังโหลดข้อมูล…",
}: {
  label?: string;
}) {
  return (
    <div role="status" className="space-y-4 motion-safe:animate-pulse">
      <span className="sr-only">{label}</span>
      <div className="h-9 w-40 rounded-lg bg-muted" />
      <div className="h-20 rounded-xl border bg-muted/40" />
      <div className="divide-y rounded-xl border">
        {[1, 2, 3, 4].map((key) => (
          <div
            key={key}
            className="flex items-center justify-between gap-4 p-4"
          >
            <div className="w-2/3 space-y-2">
              <div className="h-3 w-1/3 rounded bg-muted" />
              <div className="h-4 rounded bg-muted" />
            </div>
            <div className="h-6 w-20 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
