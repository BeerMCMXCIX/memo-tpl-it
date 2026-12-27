import { DateRangePicker } from "@/components/ui/date-range-picker";

type Props = {
  date?: string;
  dateTo?: string;
  year?: number;
  month?: number;
  day?: number;
  period: string;
};

export function MemoDateRange({ date, dateTo, ...period }: Props) {
  return (
    <DateRangePicker
      {...period}
      startName="date"
      endName="dateTo"
      date={date}
      dateTo={dateTo ?? date}
    />
  );
}
