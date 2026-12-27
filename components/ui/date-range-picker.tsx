"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { formatThaiDate } from "@/lib/thai-date";

type Range = { date?: string; dateTo?: string };
type Props = Range & {
  startName?: string;
  endName?: string;
  year?: number;
  month?: number;
  day?: number;
  period?: string;
};

const weekdays = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "long", timeZone: "UTC" });
const bangkokDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Bangkok",
  calendar: "gregory",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// ISO dates are civil days in Bangkok. Use UTC arithmetic to ignore the device timezone.
function shift(date: string, days: number) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function monthStart(date: string, offset = 0) {
  const value = new Date(date);
  value.setUTCMonth(value.getUTCMonth() + offset, 1);
  return value.toISOString().slice(0, 10);
}

function presets(today: string) {
  const first = monthStart(today);
  return [
    { label: "วันนี้", date: today },
    { label: "เมื่อวาน", date: shift(today, -1) },
    { label: "7 วันล่าสุด", date: shift(today, -6), dateTo: today },
    { label: "เดือนนี้", date: first, dateTo: shift(monthStart(first, 1), -1) },
    { label: "เดือนที่แล้ว", date: monthStart(first, -1), dateTo: shift(first, -1) },
  ];
}

export function DateRangePicker({
  date,
  dateTo,
  startName = "from",
  endName = "to",
  year,
  month,
  day,
  period = "",
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<Range>({ date, dateTo });
  const [legacy, setLegacy] = useState(Boolean(period));
  const [today, setToday] = useState("");
  const [visible, setVisible] = useState("");
  const [start, setStart] = useState("");
  const [hover, setHover] = useState("");
  const label = range.date && range.dateTo
    ? range.date === range.dateTo
      ? formatThaiDate(range.date)
      : `${formatThaiDate(range.date)} – ${formatThaiDate(range.dateTo)}`
    : range.date ? `ตั้งแต่ ${formatThaiDate(range.date)}`
    : range.dateTo ? `ถึง ${formatThaiDate(range.dateTo)}`
    : legacy ? period : "";

  useEffect(() => {
    const form = root.current?.closest("form");
    function reset() {
      setRange({});
      setLegacy(false);
      setVisible("");
    }
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  function toggle(open: boolean) {
    setStart("");
    setHover("");
    if (!open) return setVisible("");
    const now = bangkokDate.format(new Date());
    setToday(now);
    const initialYear = legacy && year && year > 543 ? String(year - 543).padStart(4, "0") : now.slice(0, 4);
    const initialMonth = legacy && month ? String(month).padStart(2, "0") : now.slice(5, 7);
    setVisible(monthStart(range.date ?? range.dateTo ?? `${initialYear}-${initialMonth}-01`));
  }

  function choose(from?: string, to?: string) {
    setRange({ date: from, dateTo: to ?? from });
    setLegacy(false);
    toggle(false);
  }

  function selectDay(value: string) {
    if (!start) {
      setStart(value);
      setHover("");
    } else if (value < start) {
      choose(value, start);
    } else {
      choose(start, value);
    }
  }

  const first = new Date(visible);
  const last = new Date(first.getTime());
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const anchor = start || range.date || range.dateTo;
  const endpoint = start ? hover || start : range.dateTo || anchor;
  const [low, high] = anchor && endpoint && endpoint < anchor ? [endpoint, anchor] : [anchor, endpoint];

  return (
    <div ref={root} className="grid min-w-0 content-start gap-1">
      <span>ช่วงวันที่</span>
      {range.date && <input type="hidden" name={startName} value={range.date} />}
      {range.dateTo && <input type="hidden" name={endName} value={range.dateTo} />}
      {legacy && year && <input type="hidden" name="year" value={year} />}
      {legacy && month && <input type="hidden" name="month" value={month} />}
      {legacy && day && <input type="hidden" name="day" value={day} />}
      <Popover.Root open={Boolean(visible)} onOpenChange={toggle}>
        <div className="flex min-w-0 items-center rounded-lg border bg-background">
          <Popover.Trigger asChild>
            <Button type="button" variant="ghost" aria-label={`ช่วงวันที่ ${label || "ทุกวัน"}`}
              className="min-h-10 h-auto min-w-0 flex-1 justify-start py-2 text-left font-normal whitespace-normal">
              <CalendarDays className="text-teal-700" />
              <span className={label ? "" : "text-muted-foreground"}>{label || "เลือกวันหรือช่วงวันที่"}</span>
            </Button>
          </Popover.Trigger>
          {label && (
            <Button type="button" variant="ghost" size="icon" className="mr-1"
              aria-label="ล้างช่วงวันที่" onClick={() => choose()}>
              <X />
            </Button>
          )}
        </div>
          <Popover.Portal>
            <Popover.Content align="start" sideOffset={6} collisionPadding={10} aria-label="เลือกช่วงวันที่ พ.ศ."
              className="z-50 max-h-[var(--radix-popover-content-available-height)] w-88 max-w-[calc(100vw-20px)] overflow-y-auto rounded-xl border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
              {visible && <>
              <div className="flex flex-wrap gap-1.5 border-b pb-3">
                {presets(today).map((item) => (
                  <Button key={item.label} type="button" variant="outline" size="sm"
                    onClick={() => choose(item.date, item.dateTo)}>
                    {item.label}
                  </Button>
                ))}
              </div>
              <div className="my-2 flex items-center justify-between">
                <Button type="button" variant="ghost" size="icon" aria-label="เดือนก่อนหน้า"
                  disabled={visible === "0001-01-01"} onClick={() => setVisible(monthStart(visible, -1))}>
                  <ChevronLeft />
                </Button>
                <div className="flex items-center gap-1 font-medium" aria-live="polite">
                  {monthLabel.format(first)} พ.ศ.
                  <select aria-label="ปี พ.ศ." className="rounded-md border bg-background p-1"
                    value={first.getUTCFullYear()}
                    onChange={(event) => setVisible(event.target.value.padStart(4, "0") + visible.slice(4))}>
                    {Array.from({ length: 41 }, (_, i) => first.getUTCFullYear() - 20 + i)
                      .filter((y) => y > 0 && y <= 9999)
                      .map((y) => <option key={y} value={y}>{y + 543}</option>)}
                  </select>
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label="เดือนถัดไป"
                  disabled={visible === "9999-12-01"} onClick={() => setVisible(monthStart(visible, 1))}>
                  <ChevronRight />
                </Button>
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center tabular-nums" onMouseLeave={() => setHover("")}>
                {weekdays.map((name) => <span key={name} className="py-1 text-xs text-muted-foreground">{name}</span>)}
                {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={i} />)}
                {Array.from({ length: last.getUTCDate() }, (_, i) => {
                  const value = shift(visible, i);
                  const edge = value === low || value === high;
                  const inside = Boolean(low && high && value > low && value < high);
                  return (
                    <button key={value} type="button" aria-label={formatThaiDate(value)}
                      aria-current={value === today ? "date" : undefined}
                      aria-pressed={start ? value === start : edge || inside}
                      onClick={() => selectDay(value)} onMouseEnter={() => setHover(value)}
                      className={`h-9 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-700 ${
                        edge ? "rounded-lg bg-teal-700 font-semibold text-white"
                          : inside ? "bg-teal-50 text-teal-900" : "rounded-lg hover:bg-muted"
                      } ${value === today && !edge ? "rounded-lg ring-1 ring-teal-600 ring-inset" : ""}`}>
                      {i + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {start ? `เริ่ม ${formatThaiDate(start)} · เลือกวันสิ้นสุด` : "เลือกวันที่เริ่มต้น"}
                </span>
                {start ? (
                  <Button type="button" size="sm" className="bg-teal-700 text-white hover:bg-teal-800"
                    onClick={() => choose(start)}>เลือกวันเดียว</Button>
                ) : (
                  <Popover.Close asChild>
                    <Button type="button" size="sm" variant="ghost">ปิด</Button>
                  </Popover.Close>
                )}
              </div>
              </>}
            </Popover.Content>
          </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
