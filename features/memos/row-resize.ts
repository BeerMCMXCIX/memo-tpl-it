import { Plugin } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { MAX_ROW_HEIGHT, MIN_ROW_HEIGHT } from "./format";

// Use a guide outside the editable DOM. Commit a single undoable transaction
// on release so dragging never repaginates the table under the pointer.
function attachRowResize(view: EditorView) {
  const root = view.dom;
  let cancelDrag: (() => void) | undefined;

  function start(event: PointerEvent) {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      !view.editable ||
      view.composing ||
      !(event.target instanceof Element) ||
      root.closest("[inert]")
    )
      return;
    const cell = event.target.closest<HTMLTableCellElement>("td, th");
    if (!cell || !root.contains(cell)) return;
    const rect = cell.getBoundingClientRect();
    // Leave column handles and merged-cell interiors to ProseMirror.
    if (event.clientX < rect.left + 6 || event.clientX > rect.right - 6) return;
    const first = cell.closest("tr");
    const table = cell.closest("table");
    if (!first || !table) return;
    const index = first.rowIndex + cell.rowSpan - 1;
    const row =
      Math.abs(rect.bottom - event.clientY) <= 5
        ? table.rows.item(index)
        : Math.abs(rect.top - event.clientY) <= 3 && first.rowIndex > 0
          ? table.rows.item(first.rowIndex - 1)
          : null;
    if (!row) return;

    const snapshot = view.state.doc;
    const pos = view.posAtDOM(row, 0) - 1;
    if (pos < 0 || snapshot.nodeAt(pos)?.type.name !== "tableRow") return;
    event.preventDefault();
    event.stopPropagation();
    cancelDrag?.();

    const bounds = row.getBoundingClientRect();
    const pointerId = event.pointerId;
    const startY = event.clientY;
    const guide = document.createElement("div");
    guide.className = "memo-row-guide";
    guide.setAttribute("aria-hidden", "true");
    guide.style.left = `${bounds.left}px`;
    guide.style.width = `${bounds.width}px`;
    document.body.appendChild(guide);
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };

    function stop() {
      controller.abort();
      guide.remove();
      cancelDrag = undefined;
    }
    function height(y: number) {
      return Math.max(
        MIN_ROW_HEIGHT,
        Math.min(MAX_ROW_HEIGHT, Math.round(bounds.height + y - startY)),
      );
    }
    function move(pointer: PointerEvent) {
      if (pointer.pointerId !== pointerId) return;
      const value = height(pointer.clientY);
      guide.style.top = `${bounds.top + value}px`;
      guide.dataset.height = `${value} px`;
    }
    cancelDrag = stop;
    move(event);
    window.addEventListener("pointermove", move, options);
    window.addEventListener(
      "pointerup",
      (pointer) => {
        if (pointer.pointerId !== pointerId) return;
        stop();
        if (
          Math.abs(pointer.clientY - startY) < 2 ||
          view.state.doc !== snapshot ||
          !view.editable ||
          root.closest("[inert]")
        )
          return;
        view.dispatch(
          view.state.tr.setNodeAttribute(
            pos,
            "rowHeight",
            height(pointer.clientY),
          ),
        );
      },
      options,
    );
    window.addEventListener("pointercancel", stop, options);
    window.addEventListener("blur", stop, options);
    window.addEventListener("scroll", stop, options);
    window.addEventListener(
      "keydown",
      (key) => {
        if (key.key === "Escape") stop();
      },
      options,
    );
  }

  root.addEventListener("pointerdown", start, true);
  return {
    destroy() {
      cancelDrag?.();
      root.removeEventListener("pointerdown", start, true);
    },
  };
}

export function rowResizePlugin() {
  return new Plugin({ view: attachRowResize });
}
