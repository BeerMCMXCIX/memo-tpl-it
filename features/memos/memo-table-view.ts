import { TableView } from "@tiptap/extension-table";
import type { Node as EditorNode } from "@tiptap/pm/model";
import { TableMap } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import {
  columnPercent,
  fitColumns,
  MIN_COLUMN,
  TABLE_SPACE,
} from "./table-widths";

function widthsFor(node: EditorNode) {
  const widths: number[] = [];
  node.firstChild?.forEach(({ attrs }) => {
    for (let i = 0; i < attrs.colspan; i++)
      widths.push(attrs.colwidth?.[i] ?? 0);
  });
  return fitColumns(widths);
}

export class MemoTableView extends TableView {
  private widths: number[] = [];
  private cancel?: () => void;

  constructor(
    node: EditorNode,
    min: number,
    private readonly editorView: EditorView,
    attrs?: Record<string, string>,
  ) {
    super(node, min, editorView, attrs);
    this.fit();
    this.table.addEventListener("pointermove", this.hover);
    this.table.addEventListener("pointerleave", this.leave);
    this.table.addEventListener("pointerdown", this.start, true);
  }

  private fit() {
    this.widths = widthsFor(this.node);
    this.table.style.width = "100%";
    this.table.style.minWidth = "0";
    Array.from(this.colgroup.children).forEach((col, index) => {
      if (col instanceof HTMLTableColElement) {
        col.style.minWidth = "0";
        col.style.width = columnPercent(this.widths[index]);
      }
    });
  }

  update(node: EditorNode) {
    if (node === this.node) return true;
    if (!super.update(node)) return false;
    this.fit();
    return true;
  }

  private divider(event: PointerEvent) {
    if (!(event.target instanceof Element)) return;
    const cell = event.target.closest("td, th");
    if (!cell || cell.closest("table") !== this.table) return;
    const rect = cell.getBoundingClientRect();
    const right = Math.abs(event.clientX - rect.right) <= 5;
    if (!right && Math.abs(event.clientX - rect.left) > 5) return;
    const view = this.editorView;
    const pos = view.state.doc.resolve(view.posAtDOM(cell, 0));
    if (pos.depth < 3 || !pos.node(-2).eq(this.node)) return;
    const start = pos.start(-2); // cell -> row -> table content
    const map = TableMap.get(this.node);
    const bounds = map.findCell(pos.before() - start);
    const edge = right ? bounds.right : bounds.left;
    if (edge <= 0 || edge >= map.width || map.width !== this.widths.length)
      return;
    return { edge, start, map, x: right ? rect.right : rect.left };
  }

  private hover = (event: PointerEvent) => {
    if (!this.cancel && !event.buttons)
      this.table.style.cursor = this.divider(event) ? "col-resize" : "";
  };

  private leave = () => {
    if (!this.cancel) this.table.style.cursor = "";
  };

  private start = (event: PointerEvent) => {
    const view = this.editorView;
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      !view.editable ||
      view.composing ||
      this.table.closest("[inert]") ||
      this.cancel
    )
      return;
    const hit = this.divider(event);
    if (!hit) return;
    event.preventDefault();
    event.stopPropagation();

    const { edge, start, map, x } = hit;
    const snapshot = view.state.doc;
    const widths = this.widths.slice();
    const left = widths[edge - 1];
    const right = widths[edge];
    const fragment = Array.from(this.table.getClientRects()).find(
      (rect) =>
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom,
    );
    if (!fragment) return;
    const scale = (fragment.width - 1) / TABLE_SPACE;
    if (scale <= 0) return;
    const delta = (clientX: number) =>
      Math.max(
        MIN_COLUMN - left,
        Math.min(right - MIN_COLUMN, (clientX - event.clientX) / scale),
      );

    const guide = document.createElement("div");
    guide.className = "memo-column-guide";
    guide.style.top = `${fragment.top}px`;
    guide.style.height = `${fragment.height}px`;
    guide.style.left = `${x}px`;
    document.body.appendChild(guide);
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const stop = () => {
      controller.abort();
      guide.remove();
      this.cancel = undefined;
      this.leave();
    };
    this.cancel = stop;
    window.addEventListener(
      "pointermove",
      (pointer) => {
        if (pointer.pointerId === event.pointerId)
          guide.style.left = `${x + delta(pointer.clientX) * scale}px`;
      },
      options,
    );
    window.addEventListener(
      "pointerup",
      (pointer) => {
        if (pointer.pointerId !== event.pointerId) return;
        stop();
        const change = delta(pointer.clientX);
        if (
          Math.abs(change) < 0.5 ||
          view.state.doc !== snapshot ||
          !view.editable ||
          this.table.closest("[inert]")
        )
          return;
        widths[edge - 1] = left + change;
        widths[edge] = right - change;

        // Freeze the other dividers, including those crossing merged cells.
        const tr = view.state.tr;
        const seen = new Set<number>();
        map.map.forEach((offset, index) => {
          if (seen.has(offset)) return;
          seen.add(offset);
          const cell = this.node.nodeAt(offset);
          if (!cell) return;
          const col = index % map.width;
          tr.setNodeAttribute(
            start + offset,
            "colwidth",
            widths.slice(col, col + cell.attrs.colspan),
          );
        });
        view.dispatch(tr);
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
  };

  destroy() {
    this.cancel?.();
    this.table.removeEventListener("pointermove", this.hover);
    this.table.removeEventListener("pointerleave", this.leave);
    this.table.removeEventListener("pointerdown", this.start, true);
  }
}
