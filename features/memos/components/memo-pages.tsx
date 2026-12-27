"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { fitSignatures } from "../fit-signatures";
import { memoFontClasses } from "../fonts";
import { placeMemoSignatures, type MemoPageLayout } from "../page-layout";

// ระยะห่างระหว่างคอลัมน์ (ต้องตรงกับ column-gap ใน memo.css)
// เส้นขอบตารางแบบ border-collapse ล้นออกนอกคอลัมน์ได้ครึ่งเส้น ถ้าไม่มีช่องว่าง
// ส่วนที่ล้นจะไปโผล่ที่ขอบซ้ายของหน้าถัดไปเป็นเส้นลอย
const COLUMN_GAP = 32;
type Layout = { width: number; height: number; pages: MemoPageLayout[] };

/** Use the browser's column fragmentation for text, lists and table rows.
 * Each A4 sheet shows one fixed column of the same flow, on screen and in print.
 * The off-screen source provides one complete, non-duplicated accessible document.
 */
export function MemoPages({
  modern,
  header,
  content,
  signatures,
}: {
  modern: boolean;
  header: ReactNode;
  content: ReactNode;
  signatures: ReactNode[];
}) {
  const source = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = source.current;
    if (!element) return;
    let cancelled = false;

    async function prepare() {
      setLayout(null);
      setError("");
      try {
        // Resolve styles in the offscreen source before waiting for lazy web fonts.
        element!.getBoundingClientRect();
        await document.fonts.ready;
        await Promise.all(
          Array.from(element!.querySelectorAll("img")).map((image) =>
            image.decode(),
          ),
        );
        if (cancelled) return;

        const frame = element!.querySelector<HTMLElement>(".memo-sheet-frame")!;
        const heading =
          element!.querySelector<HTMLElement>(".memo-sheet-header")!;
        const flow = element!.querySelector<HTMLElement>(".memo-column-flow")!;
        const marker = element!.querySelector<HTMLElement>(".memo-flow-end")!;
        // 12px body inset on each side, plus 2px rounding allowance.
        const width = frame.clientWidth - 24;
        const height = Math.floor(
          frame.clientHeight - heading.getBoundingClientRect().height - 26,
        );
        if (height < 120 || width <= 0) {
          throw new Error(
            "หัวเอกสารสูงเกินพื้นที่กระดาษ กรุณาลดความยาวเรื่องหรือผู้รับ",
          );
        }

        flow.style.setProperty("--memo-flow-width", `${width}px`);
        flow.style.setProperty("--memo-flow-height", `${height}px`);
        // Measure indivisible rows before enabling columns, so oversized rows
        // produce an explicit error instead of being silently clipped.
        flow.style.columnCount = "auto";
        flow.style.height = "auto";
        const oversizedRow = Array.from(flow.querySelectorAll("tr")).some(
          (row) => row.getBoundingClientRect().height > height,
        );
        flow.style.removeProperty("column-count");
        flow.style.removeProperty("height");
        if (oversizedRow)
          throw new Error(
            "มีแถวตารางสูงเกินหนึ่งหน้า กรุณาแบ่งเนื้อหาในแถวนั้นก่อนพิมพ์",
          );

        const origin = flow.getBoundingClientRect();
        const end = marker.getBoundingClientRect();
        let lastColumn = Math.max(
          0,
          Math.round((end.left - origin.left) / (width + COLUMN_GAP)),
        );
        let usedHeight = Math.max(0, end.top - origin.top);
        // The measuring marker alone can spill onto an otherwise empty page.
        if (lastColumn > 0 && usedHeight < 1) {
          lastColumn -= 1;
          usedHeight = height;
        }
        fitSignatures(element!);
        const rows = Array.from(
          element!.querySelectorAll<HTMLElement>(
            ".memo-signature-measure > section",
          ),
        );
        const pages = placeMemoSignatures(
          lastColumn,
          usedHeight,
          height,
          rows.map((row) => Math.ceil(row.getBoundingClientRect().height)),
        );
        if (!cancelled) setLayout({ width, height, pages });
      } catch (cause) {
        if (!cancelled)
          setError(
            cause instanceof Error &&
              cause.message &&
              !(cause instanceof DOMException)
              ? cause.message
              : "โหลดรูปไม่ครบ กรุณาโหลดหน้าใหม่ก่อนพิมพ์",
          );
      }
    }

    void prepare();
    return () => {
      cancelled = true;
    };
  }, [modern, header, content, signatures]);

  const flowContent = (
    <>
      <div className="memo-body">{content}</div>
      <div className="memo-flow-end" />
    </>
  );
  const flowStyle = layout
    ? ({
        "--memo-flow-width": `${layout.width}px`,
        "--memo-flow-height": `${layout.height}px`,
      } as CSSProperties)
    : undefined;

  return (
    <div
      className={`memo-pages ${memoFontClasses}`}
      data-memo-layout={modern ? "2" : undefined}
      data-memo-ready={layout ? "true" : "false"}
      data-memo-error={error ? "true" : "false"}
    >
      <div ref={source} className="memo-measure-source">
        <div className="memo-sheet-frame">
          <div className="memo-sheet-header">{header}</div>
          <div className="memo-column-flow">{flowContent}</div>
        </div>
        <div className="memo-page-signatures memo-signature-measure">
          {signatures}
        </div>
      </div>
      {!layout && (
        <p
          className="memo-pagination-status p-6 text-center text-sm"
          role={error ? "alert" : "status"}
        >
          {error || "กำลังโหลดรูปและจัดหน้ากระดาษ…"}
        </p>
      )}
      {layout && (
        <>
          <p
            role="status"
            className="mb-4 text-center text-xs text-slate-500 print:hidden"
          >
            ทั้งหมด {layout.pages.length} หน้า
          </p>
          <div className="memo-sheet-list" aria-hidden="true">
            {layout.pages.map((page, index) => (
              <article key={index} className="memo-paper memo-sheet">
                <div className="memo-sheet-frame">
                  <div className="memo-sheet-header">{header}</div>
                  <div className="memo-sheet-body">
                    {page.column !== null && (
                      <div
                        className="memo-column-window"
                        style={{ width: layout.width, height: layout.height }}
                      >
                        <div
                          className="memo-column-flow"
                          style={{
                            ...flowStyle,
                            transform: `translateX(-${page.column * (layout.width + COLUMN_GAP)}px)`,
                          }}
                        >
                          {flowContent}
                        </div>
                      </div>
                    )}
                    <div className="memo-page-signatures" style={{ bottom: 2 }}>
                      {page.signatures.map((row) => (
                        <div key={row}>{signatures[row]}</div>
                      ))}
                    </div>
                  </div>
                </div>
                <footer className="memo-sheet-number">
                  หน้า {index + 1} / {layout.pages.length}
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
