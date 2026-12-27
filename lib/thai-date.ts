export function formatThaiDate(value: Date | string) {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    calendar: "buddhist",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}
