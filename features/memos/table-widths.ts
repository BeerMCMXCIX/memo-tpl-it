// A4 frame (190 mm) minus two borders, 12px padding on each side and the
// collapsed table border. Store pixel widths but render as shares of the page.
export const TABLE_SPACE = Math.round((190 * 96) / 25.4) - 2 - 24 - 1;
export const MIN_COLUMN = 25;

export function fitColumns(widths: number[]) {
  if (!widths.length) return [];
  const minimum = Math.min(MIN_COLUMN, TABLE_SPACE / widths.length);
  const fixed = widths.map((width) =>
    width > 0 ? Math.max(minimum, width) : 0,
  );
  const auto = fixed.filter((width) => !width).length;
  const total = fixed.reduce((sum, width) => sum + width, 0);
  if (auto && total + auto * minimum <= TABLE_SPACE) {
    const remaining = (TABLE_SPACE - total) / auto;
    return fixed.map((width) => width || remaining);
  }
  if (!auto && total <= TABLE_SPACE) {
    return fixed.map((width) => (width * TABLE_SPACE) / total);
  }

  // Old oversized tables and newly inserted columns must fit too.
  const extra = fixed.map((width) => Math.max(0, width - minimum));
  const sum = extra.reduce((acc, value) => acc + value, 0);
  const free = TABLE_SPACE - minimum * widths.length;
  return extra.map(
    (value) => minimum + (sum ? (value * free) / sum : free / widths.length),
  );
}

export function columnPercent(width: number) {
  return `${(width * 100) / TABLE_SPACE}%`;
}
