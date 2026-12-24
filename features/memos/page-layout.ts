export type MemoPageLayout = { column: number | null; signatures: number[] };

/** Shared by the editable sheets and the print renderer. */
export function placeMemoSignatures(
  lastColumn: number,
  usedHeight: number,
  height: number,
  rowHeights: number[],
): MemoPageLayout[] {
  const pages: MemoPageLayout[] = Array.from(
    { length: lastColumn + 1 },
    (_, column) => ({ column, signatures: [] }),
  );
  let signatureHeight = 0;
  for (const [index, rowHeight] of rowHeights.entries()) {
    if (rowHeight > height)
      throw new Error(
        "แถวผู้ลงนามสูงเกินหนึ่งหน้า กรุณาลดความยาวข้อมูลผู้ลงนาม",
      );
    let page = pages[pages.length - 1];
    const gap = page.signatures.length ? 16 : 0;
    const contentGap = page.column === null ? 0 : 24;
    if (usedHeight + contentGap + signatureHeight + gap + rowHeight > height) {
      page = { column: null, signatures: [] };
      pages.push(page);
      usedHeight = 0;
      signatureHeight = 0;
    }
    signatureHeight += (page.signatures.length ? 16 : 0) + rowHeight;
    page.signatures.push(index);
  }
  return pages;
}
