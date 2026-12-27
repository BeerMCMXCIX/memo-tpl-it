"use client";

import type { MemoIssuance } from "../types";

import { useEffect, useRef, useState } from "react";
import { EditorContent, type Editor } from "@tiptap/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fitSignatures } from "../fit-signatures";
import { memoFontClasses } from "../fonts";
import { placeMemoSignatures, type MemoPageLayout } from "../page-layout";
import type { MemoSignature } from "../types";
import { MemoPaperHeader, renderMemoSignatureRows } from "./memo-paper-parts";

const PAGE_GAP = 24;

// One contenteditable, one ProseMirror document and one undo history.
// Native CSS fragmentation moves content across columns without transactions,
// artificial paragraphs, cloned editors or DOM replacement during composition.
export function MemoLivePages({
  modern,
  editor,
  subject,
  recipient,
  preparedByName,
  issuance,
  signatures,
  disabled,
}: {
  modern: boolean;
  editor: Editor;
  subject: string;
  recipient: string;
  preparedByName: string;
  issuance?: MemoIssuance;
  signatures: MemoSignature[];
  disabled: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const signatureMeasure = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<MemoPageLayout[]>([
    { column: 0, signatures: [] },
  ]);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState("");
  const stride = useRef((210 * 96) / 25.4 + PAGE_GAP);
  const pageCount = useRef(1);

  useEffect(() => {
    const paper = sheet.current;
    const columns = flow.current;
    const marker = end.current;
    const measure = signatureMeasure.current;
    const scroll = viewport.current;
    if (!paper || !columns || !marker || !measure || !scroll) return;
    const frame = paper.querySelector<HTMLElement>(".memo-sheet-frame")!;
    const header = paper.querySelector<HTMLElement>(".memo-sheet-header")!;
    const editorDom = editor.view.dom;
    let scheduled = 0;
    let followCaret = false;
    let disposed = false;
    let needsFit = true;

    function update() {
      scheduled = 0;
      if (disposed || editor.isDestroyed) return;
      // Do not reposition the composing text while a Thai/IME input is active.
      if (editor.view.composing) return;
      const width = frame.clientWidth - 24;
      const height = Math.floor(
        frame.clientHeight - header.getBoundingClientRect().height - 26,
      );
      if (height < 120) {
        setError(
          "หัวเอกสารสูงเกินพื้นที่กระดาษ กรุณาลดความยาวเรื่องหรือผู้รับ",
        );
        return;
      }
      stride.current = paper!.getBoundingClientRect().width + PAGE_GAP;
      const origin = paper!.getBoundingClientRect();
      columns!.style.width = `${width}px`;
      columns!.style.height = `${height}px`;
      columns!.style.columnGap = `${stride.current - width}px`;
      columns!.style.left = `${frame.getBoundingClientRect().left - origin.left + 13}px`;
      columns!.style.top = `${header.getBoundingClientRect().bottom - origin.top + 12}px`;
      columns!.style.setProperty("--memo-flow-height", `${height}px`);
      // Use the same fractional A4 width as the print measurement in memo.css.
      if (needsFit) {
        fitSignatures(measure!);
        needsFit = false;
      }

      const base = columns!.getBoundingClientRect();
      const last = marker!.getBoundingClientRect();
      let lastColumn = Math.max(
        0,
        Math.round((last.left - base.left) / stride.current),
      );
      let usedHeight = Math.max(0, last.top - base.top);
      if (lastColumn > 0 && usedHeight < 1) {
        lastColumn -= 1;
        usedHeight = height;
      }
      let next: MemoPageLayout[];
      try {
        next = placeMemoSignatures(
          lastColumn,
          usedHeight,
          height,
          Array.from(measure!.children).map((row) =>
            Math.ceil(row.getBoundingClientRect().height),
          ),
        );
        const oversizedRow = Array.from(editorDom.querySelectorAll("tr")).some(
          (row) => {
            const rect = row.getBoundingClientRect();
            return rect.height > height + 1 || rect.width > width + 1;
          },
        );
        setError(
          oversizedRow
            ? "มีแถวตารางใหญ่เกินพื้นที่หนึ่งหน้า กรุณาแบ่งเนื้อหาในแถวนั้นก่อนออกเอกสาร"
            : "",
        );
      } catch (cause) {
        next = Array.from({ length: lastColumn + 1 }, (_, column) => ({
          column,
          signatures: [],
        }));
        setError(
          cause instanceof Error
            ? cause.message
            : "ไม่สามารถจัดตำแหน่งผู้ลงนามได้",
        );
      }
      pageCount.current = next.length;
      setPages((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
      setCurrentPage((previous) => Math.min(previous, next.length));

      if (followCaret && editor.isFocused && editor.state.selection.empty) {
        followCaret = false;
        const caret = editor.view.coordsAtPos(editor.state.selection.head);
        const bounds = scroll!.getBoundingClientRect();
        const column = Math.max(
          0,
          Math.floor((caret.left - base.left + 1) / stride.current),
        );
        if (caret.left < bounds.left + 24 || caret.right > bounds.right - 24) {
          scroll!.scrollLeft = column * stride.current;
        }
        setCurrentPage(Math.min(column + 1, next.length));
      }
    }

    function schedule() {
      if (!scheduled && !disposed) scheduled = requestAnimationFrame(update);
    }
    function onEdit() {
      followCaret = true;
      schedule();
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(header);
    observer.observe(measure);
    observer.observe(editorDom);
    // Images can finish loading or be resized before a document transaction.
    const observedImages = new Set<Element>();
    function watchImages() {
      const images = new Set<Element>(editorDom.querySelectorAll("img"));
      for (const image of observedImages) {
        if (!images.has(image)) {
          observer.unobserve(image);
          observedImages.delete(image);
        }
      }
      for (const image of images) {
        if (!observedImages.has(image)) {
          observer.observe(image);
          observedImages.add(image);
        }
      }
      onEdit();
    }
    editor.on("update", watchImages);
    editor.on("selectionUpdate", onEdit);
    editorDom.addEventListener("compositionend", onEdit);
    editorDom.addEventListener("load", schedule, true);
    header.addEventListener("load", schedule, true);
    watchImages();
    function onFontsReady() {
      if (disposed) return;
      needsFit = true;
      schedule();
    }
    document.fonts.addEventListener("loadingdone", onFontsReady);
    void document.fonts.ready.then(onFontsReady);
    return () => {
      disposed = true;
      cancelAnimationFrame(scheduled);
      document.fonts.removeEventListener("loadingdone", onFontsReady);
      observer.disconnect();
      editor.off("update", watchImages);
      editor.off("selectionUpdate", onEdit);
      editorDom.removeEventListener("compositionend", onEdit);
      editorDom.removeEventListener("load", schedule, true);
      header.removeEventListener("load", schedule, true);
    };
  }, [editor, modern, subject, recipient, preparedByName, issuance, signatures]);

  function goToPage(page: number) {
    const target = Math.max(1, Math.min(page, pageCount.current));
    viewport.current?.scrollTo({
      left: (target - 1) * stride.current,
      behavior: "auto",
    });
    setCurrentPage(target);
  }

  const rows = renderMemoSignatureRows(signatures, preparedByName);
  return (
    <div
      className={`memo-live-pages ${memoFontClasses}`}
      data-memo-layout={modern ? "2" : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-slate-50 px-4 py-2 text-xs text-slate-600">
        <span>
          A4 · แบ่งหน้าอัตโนมัติขณะพิมพ์ · เลื่อนแนวนอนเพื่อดูหน้าถัดไป
        </span>
        <nav aria-label="หน้ากระดาษ Memo" className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="หน้าก่อนหน้า"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span aria-live="polite">
            หน้า {currentPage} / {pages.length}
          </span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="หน้าถัดไป"
            disabled={currentPage >= pages.length}
            onClick={() => goToPage(currentPage + 1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      </div>
      {error && (
        <p
          role="alert"
          className="border-b border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {error}
        </p>
      )}
      <div
        ref={viewport}
        inert={disabled}
        className="memo-live-viewport"
        onScroll={() => {
          const scroll = viewport.current;
          if (!scroll) return;
          setCurrentPage((previous) => {
            // A wide window may show several sheets. Keep the selected page while
            // it is visible instead of resetting navigation to the leftmost page.
            const center =
              24 +
              (previous - 1) * stride.current +
              (stride.current - PAGE_GAP) / 2;
            if (
              center >= scroll.scrollLeft &&
              center <= scroll.scrollLeft + scroll.clientWidth
            )
              return previous;
            return Math.min(
              pageCount.current,
              Math.max(1, Math.floor(scroll.scrollLeft / stride.current) + 1),
            );
          });
        }}
      >
        <div
          className="memo-live-stage"
          onMouseDown={(event) => {
            if (
              disabled ||
              event.button !== 0 ||
              !(event.target instanceof HTMLElement)
            )
              return;
            // Blank sheet space must remain a usable click target without stealing
            // pointer events from text selection, tables or image resize handles.
            if (
              event.target !== event.currentTarget &&
              event.target !== flow.current &&
              event.target !== end.current
            )
              return;
            const bounds = flow.current?.getBoundingClientRect();
            if (
              !bounds ||
              event.clientY < bounds.top ||
              event.clientY > bounds.bottom
            )
              return;
            const x = (event.clientX - bounds.left) % stride.current;
            if (x < 0 || x > bounds.width) return;
            event.preventDefault();
            const position = editor.view.posAtCoords({
              left: event.clientX,
              top: event.clientY,
            });
            if (position)
              editor.chain().focus().setTextSelection(position.pos).run();
            else editor.commands.focus("end");
          }}
        >
          <div className="memo-live-sheets">
            {pages.map((page, index) => (
              <article
                ref={index === 0 ? sheet : undefined}
                key={index}
                className="memo-paper memo-sheet"
              >
                <div className="memo-sheet-frame">
                  <div className="memo-sheet-header">
                    <MemoPaperHeader
                      memo={{
                        subject,
                        recipient,
                        documentNumber: issuance?.documentNumber ?? null,
                        issuedAt: issuance?.issuedAt ?? null,
                      }}
                    />
                  </div>
                  <div className="memo-sheet-body">
                    <div className="memo-page-signatures" style={{ bottom: 2 }}>
                      {page.signatures.map((row) => rows[row])}
                    </div>
                  </div>
                </div>
                <footer className="memo-sheet-number">
                  หน้า {index + 1} / {pages.length}
                </footer>
              </article>
            ))}
          </div>
          <div ref={flow} className="memo-live-flow">
            <EditorContent editor={editor} className="memo-live-editor" />
            <div ref={end} className="memo-flow-end" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div
        ref={signatureMeasure}
        className="memo-live-signature-measure"
        aria-hidden="true"
      >
        {rows}
      </div>
    </div>
  );
}
