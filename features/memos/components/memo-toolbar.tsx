"use client";

import type { ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { Tooltip } from "radix-ui";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Table2,
  Trash2,
  Underline,
  Undo2,
  RemoveFormatting,
} from "lucide-react";
import { MEMO_FONTS, type MemoFont } from "../format";
import { FONT_SIZES } from "../types";

function Tool({
  label,
  children,
  onClick,
  active,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClick}
          className={`inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-md px-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4 ${active ? "bg-teal-100 text-teal-900 ring-1 ring-inset ring-teal-200" : "text-slate-700 hover:bg-slate-100"}`}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-[70] rounded-md bg-slate-900 px-3 py-2 text-xs text-white shadow-md"
        >
          {label}
          <Tooltip.Arrow className="fill-slate-900" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-r border-slate-200 px-2 last:border-r-0"
    >
      <div className="flex min-h-10 flex-wrap items-center gap-1">
        {children}
      </div>
      <p className="pb-1 pt-1 text-center text-[10px] text-slate-500">
        {label}
      </p>
    </div>
  );
}

export function MemoToolbar({
  defaultFont,
  editor,
  uploading,
  onImage,
  onMoveImage,
}: {
  defaultFont: MemoFont;
  editor: Editor;
  uploading: boolean;
  onImage: () => void;
  onMoveImage: (direction: -1 | 1) => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      underline: current.isActive("underline"),
      bullet: current.isActive("bulletList"),
      ordered: current.isActive("orderedList"),
      image: current.isActive("image"),
      table: current.isActive("table"),
      font: String(
        current.getAttributes("textStyle").fontFamily ?? defaultFont,
      ),
      vertical: String(
        current.getAttributes("tableHeader").verticalAlign ??
          current.getAttributes("tableCell").verticalAlign ??
          "top",
      ),
      fontSize: String(current.getAttributes("textStyle").fontSize ?? "16px"),
      align: String(
        current.isActive("image")
          ? current.getAttributes("image").textAlign
          : (current.getAttributes(
              current.isActive("heading") ? "heading" : "paragraph",
            ).textAlign ?? "left"),
      ),
      undo: current.can().undo(),
      redo: current.can().redo(),
      merge: current.can().mergeCells(),
      split: current.can().splitCell(),
    }),
  });

  return (
    <Tooltip.Provider delayDuration={250}>
      <div
        className="sticky top-0 z-20 rounded-t-xl border-b border-slate-200 bg-white shadow-sm"
        aria-label="เครื่องมือจัดรูปแบบเนื้อหา"
      >
        <div className="flex flex-wrap gap-y-2 p-2">
          <Group label="ประวัติ">
            <Tool
              label="ย้อนกลับ (Ctrl+Z)"
              disabled={!state.undo}
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo2 />
            </Tool>
            <Tool
              label="ทำซ้ำ (Ctrl+Shift+Z)"
              disabled={!state.redo}
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo2 />
            </Tool>
          </Group>
          <Group label="ตัวอักษร">
            <select
              aria-label="แบบอักษร"
              className="h-9 max-w-40 rounded-md border border-slate-200 bg-white px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              value={state.font}
              onChange={(event) =>
                editor
                  .chain()
                  .focus()
                  .setMark("textStyle", { fontFamily: event.target.value })
                  .run()
              }
            >
              {MEMO_FONTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="ขนาดตัวอักษร"
              className="mr-1 h-9 rounded-md border border-slate-200 bg-white px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              value={state.fontSize}
              onChange={(event) =>
                editor.chain().focus().setFontSize(event.target.value).run()
              }
            >
              {!FONT_SIZES.some((size) => size === state.fontSize) && (
                <option value={state.fontSize}>{state.fontSize}</option>
              )}
              {FONT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <Tool
              label="ตัวหนา (Ctrl+B)"
              active={state.bold}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold />
            </Tool>
            <Tool
              label="ตัวเอียง (Ctrl+I)"
              active={state.italic}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic />
            </Tool>
            <Tool
              label="ขีดเส้นใต้ (Ctrl+U)"
              active={state.underline}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <Underline />
            </Tool>
            <Tool
              label="ล้างรูปแบบตัวอักษร"
              onClick={() => editor.chain().focus().unsetAllMarks().run()}
            >
              <RemoveFormatting />
            </Tool>
          </Group>
          <Group label="ย่อหน้า">
            {(
              [
                ["left", "ชิดซ้าย", AlignLeft],
                ["center", "กึ่งกลาง", AlignCenter],
                ["right", "ชิดขวา", AlignRight],
                ["justify", "เต็มแนว", AlignJustify],
              ] as const
            ).map(([align, label, Icon]) => (
              <Tool
                key={align}
                label={label}
                active={!state.image && state.align === align}
                disabled={state.image}
                onClick={() => editor.chain().focus().setTextAlign(align).run()}
              >
                <Icon />
              </Tool>
            ))}
            <Tool
              label="รายการจุด"
              active={state.bullet}
              disabled={state.image}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List />
            </Tool>
            <Tool
              label="ลำดับเลข"
              active={state.ordered}
              disabled={state.image}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered />
            </Tool>
          </Group>
          <Group label="แทรก">
            <Tool label="แทรกรูปภาพ" onClick={onImage}>
              <ImagePlus />
              <span>{uploading ? "กำลังอัปโหลด…" : "รูปภาพ"}</span>
            </Tool>
            <Tool
              label="แทรกตาราง 3 × 3"
              disabled={state.table}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run()
              }
            >
              <Table2 />
              <span>ตาราง</span>
            </Tool>
          </Group>
        </div>
        {state.table && (
          <div
            role="group"
            aria-label="จัดการตาราง"
            className="flex flex-wrap items-center gap-1 border-t border-teal-100 bg-teal-50/60 px-3 py-2"
          >
            <span className="mr-2 text-xs font-medium text-teal-800">
              ตาราง
            </span>
            <Tool
              label="เพิ่มแถวด้านล่าง"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              เพิ่มแถว
            </Tool>
            <Tool
              label="ลบแถวที่เลือก"
              onClick={() => editor.chain().focus().deleteRow().run()}
            >
              ลบแถว
            </Tool>
            <Tool
              label="เพิ่มคอลัมน์ด้านขวา"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              เพิ่มคอลัมน์
            </Tool>
            <Tool
              label="ลบคอลัมน์ที่เลือก"
              onClick={() => editor.chain().focus().deleteColumn().run()}
            >
              ลบคอลัมน์
            </Tool>
            <Tool
              label="รวมเซลล์ที่เลือก"
              disabled={!state.merge}
              onClick={() => editor.chain().focus().mergeCells().run()}
            >
              รวมเซลล์
            </Tool>
            <Tool
              label="แยกเซลล์"
              disabled={!state.split}
              onClick={() => editor.chain().focus().splitCell().run()}
            >
              แยกเซลล์
            </Tool>
            <span className="ml-1 border-l border-teal-200 pl-3 text-xs text-teal-800">
              แนวตั้ง
            </span>
            {(
              [
                ["top", "ชิดบน"],
                ["middle", "กึ่งกลาง"],
                ["bottom", "ชิดล่าง"],
              ] as const
            ).map(([value, label]) => (
              <Tool
                key={value}
                label={`จัดแนวตั้ง ${label}`}
                active={state.vertical === value}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .setCellAttribute("verticalAlign", value)
                    .run()
                }
              >
                {label}
              </Tool>
            ))}
            <Tool
              label="คืนความสูงแถวตามเนื้อหา"
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("tableRow", { rowHeight: null })
                  .run()
              }
            >
              สูงอัตโนมัติ
            </Tool>
            <Tool
              label="ลบตาราง"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <Trash2 />
              ลบตาราง
            </Tool>
            <span className="px-2 text-xs text-slate-600">
              ลากขอบล่างของเซลล์เพื่อปรับความสูงแถว
            </span>
          </div>
        )}
        {state.image && (
          <div
            role="group"
            aria-label="จัดการรูปภาพ"
            className="flex flex-wrap items-center gap-1 border-t border-teal-100 bg-teal-50/60 px-3 py-2"
          >
            <span className="mr-2 text-xs font-medium text-teal-800">
              รูปภาพ
            </span>
            {(
              [
                ["left", "จัดรูปชิดซ้าย", AlignLeft],
                ["center", "จัดรูปกึ่งกลาง", AlignCenter],
                ["right", "จัดรูปชิดขวา", AlignRight],
              ] as const
            ).map(([align, label, Icon]) => (
              <Tool
                key={align}
                label={label}
                active={state.align === align}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("image", { textAlign: align })
                    .run()
                }
              >
                <Icon />
              </Tool>
            ))}
            <Tool label="ย้ายรูปขึ้น" onClick={() => onMoveImage(-1)}>
              <ArrowUp />
            </Tool>
            <Tool label="ย้ายรูปลง" onClick={() => onMoveImage(1)}>
              <ArrowDown />
            </Tool>
            <Tool
              label="ลบรูปภาพ"
              onClick={() => editor.chain().focus().deleteSelection().run()}
            >
              <Trash2 />
            </Tool>
            <span className="px-2 text-xs text-slate-500">
              ลากมุมรูปเพื่อปรับขนาด
            </span>
          </div>
        )}
      </div>
    </Tooltip.Provider>
  );
}
