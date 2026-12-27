import Form from "next/form";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  CalendarCheck,
  FilePlus2,
  Files,
  FileX2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MemoRow } from "@/features/memos/components/memo-row";
import { formatMemoDate } from "@/features/memos/types";
import { getDashboardData } from "../queries";
import { MonthlyChart } from "./monthly-chart";

const number = new Intl.NumberFormat("th-TH");
const panel =
  "rounded-xl border bg-card p-4 sm:p-5 text-card-foreground shadow-sm";
const history = "/memos?scope=history&creator=all";

export async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const data = await getDashboardData((await searchParams).year);
  const { totals, year, month, day, series, chartYear } = data;
  const annual = `${history}&year=${year}`;
  const monthly = `${annual}&month=${month}`;
  const stats = [
    {
      label: "ออกเอกสารทั้งหมด",
      total: totals.all,
      href: history,
      icon: Files,
    },
    {
      label: "วันนี้",
      total: totals.today,
      href: `${monthly}&day=${day}`,
      icon: CalendarCheck,
    },
    {
      label: "เดือนนี้",
      total: totals.month,
      href: monthly,
      icon: CalendarDays,
    },
    { label: "ปีนี้", total: totals.year, href: annual, icon: CalendarRange },
    {
      label: "ยกเลิกแล้ว",
      total: totals.cancelled,
      href: "/memos?status=CANCELLED&creator=all",
      icon: FileX2,
    },
  ];
  const sum = series.reduce((total, item) => total + item.total, 0);
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-teal-700">
            IT MEMO
          </p>
          <h1 className="mt-2 text-2xl font-semibold">ภาพรวมเอกสาร</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatMemoDate(data.now)} · เวลาไทย
          </p>
        </div>
        <Button asChild className="bg-teal-700 text-white hover:bg-teal-800">
          <Link href="/memos/new">
            <FilePlus2 />
            สร้าง Memo
          </Link>
        </Button>
      </header>
      <section aria-label="จำนวนเอกสาร" className="space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {stats.map(({ label, total, href, icon: Icon }, i) => (
            <Link
              key={label}
              href={href}
              className={`${panel} group transition-colors hover:border-teal-600 focus-visible:outline-teal-600 ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}
            >
              <div className="flex items-center justify-between gap-1">
                <Icon
                  aria-hidden="true"
                  className={
                    i === 4 ? "size-5 text-red-700" : "size-5 text-teal-700"
                  }
                />
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground group-hover:text-teal-700"
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums wrap-anywhere sm:text-3xl">
                {number.format(total)}
              </p>
            </Link>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          ยอดออกเอกสารรวมฉบับที่ยกเลิกแล้ว ไม่รวมฉบับร่างและรายการที่ลบ
        </p>
      </section>
      <section className={panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">สถิติการออกเอกสารรายเดือน</h2>
            <Link
              className="text-sm text-teal-700 hover:underline"
              href={`${history}&year=${chartYear}`}
            >
              ปี {chartYear} รวม {number.format(sum)} ฉบับ →
            </Link>
          </div>
          <Form action="/dashboard" className="flex items-center gap-2 text-sm">
            <label htmlFor="chart-year">ปี พ.ศ.</label>
            <select
              key={chartYear}
              name="year"
              id="chart-year"
              defaultValue={chartYear}
              className="h-9 rounded-lg border bg-background px-3"
            >
              {data.years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <Button type="submit" variant="outline">
              แสดง
            </Button>
          </Form>
        </div>
        {sum ? (
          <>
            <MonthlyChart data={series} />
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-teal-700">
                ดูยอดและเปิดรายการแต่ละเดือน
              </summary>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-6">
                {series.map(({ label, total }, i) => (
                  <Link
                    key={label}
                    className="flex justify-between rounded-lg bg-muted/60 p-3 hover:bg-muted"
                    href={`${history}&year=${chartYear}&month=${i + 1}`}
                  >
                    {label}
                    <strong>{number.format(total)}</strong>
                  </Link>
                ))}
              </div>
            </details>
          </>
        ) : (
          <p className="py-14 text-center text-sm text-muted-foreground">
            ยังไม่มีเอกสารที่ออกในปี {chartYear}
          </p>
        )}
      </section>
      <section className={panel}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">เอกสารที่ออกล่าสุด</h2>
          <Link
            href={history}
            className="text-sm text-teal-700 hover:underline"
          >
            ดูเอกสารที่เคยออกเลข →
          </Link>
        </div>
        {data.recent.length ? (
          <ul className="divide-y">
            {data.recent.map((memo) => (
              <li key={memo.id}>
                <MemoRow memo={memo} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            ยังไม่มีเอกสารที่ออกเลขแล้ว
          </p>
        )}
      </section>
    </div>
  );
}
