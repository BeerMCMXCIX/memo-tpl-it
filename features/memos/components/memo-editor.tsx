"use client";

import type { MemoIssuance } from "../types";

import { useRef } from "react";
import { useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle, FontSize } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import { toast } from "sonner";
import { MemoToolbar } from "./memo-toolbar";
import { MemoLivePages } from "./memo-live-pages";
import { Plugin } from "@tiptap/pm/state";
import type { Node as EditorNode } from "@tiptap/pm/model";
import {
  IMAGE_LIMIT_MESSAGE,
  MAX_MEMO_IMAGES,
  type MemoSignature,
} from "../types";
import { useMemoImageUpload } from "../upload";
import { MemoTableView } from "../memo-table-view";
import { MemoFormatting } from "../editor-format";
import { defaultMemoFont } from "../format";
import "../memo.css";

function countImages(doc: EditorNode) {
  let count = 0;
  doc.descendants((node) => {
    if (node.type.name === "image") count++;
  });
  return count;
}

const MemoImage = Image.extend({
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin({
        filterTransaction(transaction, state) {
          if (!transaction.docChanged) return true;
          const total = countImages(transaction.doc);
          // Allow reducing oversized legacy drafts and moving existing images.
          if (total <= MAX_MEMO_IMAGES || total <= countImages(state.doc))
            return true;
          queueMicrotask(() =>
            toast.error(IMAGE_LIMIT_MESSAGE, { id: "memo-image-limit" }),
          );
          return false;
        },
      }),
    ];
  },
  parseHTML() {
    return [{ tag: 'img[src^="/api/memos/images/"]' }];
  },
  addAttributes() {
    return {
      ...this.parent?.(),
      textAlign: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") ?? "center",
        renderHTML: (attributes) => ({ "data-align": attributes.textAlign }),
      },
    };
  },
});

export function MemoEditor({
  content,
  onChange,
  onUploading,
  disabled,
  subject,
  recipient,
  preparedByName,
  issuance,
  signatures,
}: {
  content: JSONContent;
  onChange: (content: JSONContent) => void;
  onUploading: (value: boolean) => void;
  disabled: boolean;
  subject: string;
  recipient: string;
  preparedByName: string;
  issuance?: MemoIssuance;
  signatures: MemoSignature[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: false,
        code: false,
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
      }),
      TextStyle,
      FontSize,
      MemoFormatting,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      MemoImage.configure({
        resize: {
          enabled: true,
          alwaysPreserveAspectRatio: true,
          minWidth: 50,
          minHeight: 50,
        },
      }),
      TableKit.configure({ table: { resizable: false, View: MemoTableView } }),
    ],
    content,
    editorProps: {
      attributes: {
        class: "memo-body memo-live-editable outline-none",
        "aria-label": "เนื้อหา Memo แบ่งหน้า A4 อัตโนมัติ",
      },
    },
    // ProseMirror เก็บ attrs เป็น object แบบ null prototype ซึ่ง Server Action ส่งเป็นค่าปกติไม่ได้
    // (React จะส่งเป็น temporary reference และฝั่ง server ได้รับเป็น function) จึงแปลงเป็น plain JSON ก่อน
    onUpdate: ({ editor: current }) =>
      onChange(JSON.parse(JSON.stringify(current.getJSON())) as JSONContent),
  });
  const { upload, isUploading } = useMemoImageUpload();

  async function uploadFile(file: File) {
    if (!editor || isUploading || disabled) return;
    if (countImages(editor.state.doc) >= MAX_MEMO_IMAGES) {
      toast.error(IMAGE_LIMIT_MESSAGE);
      return;
    }
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 4 * 1024 * 1024
    ) {
      toast.error("รองรับ JPG, PNG, WebP ขนาดไม่เกิน 4 MB");
      return;
    }
    onUploading(true);
    const position = editor.state.selection.from;
    try {
      const url = await upload(file);
      if (url && !editor.isDestroyed)
        editor
          .chain()
          .focus()
          .insertContentAt(Math.min(position, editor.state.doc.content.size), {
            type: "image",
            attrs: {
              src: url,
              alt: file.name,
              width: 480,
              textAlign: "center",
            },
          })
          .run();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ",
      );
    } finally {
      onUploading(false);
    }
  }

  if (!editor) return <p role="status">กำลังโหลดเครื่องมือเขียน…</p>;
  function moveImage(direction: -1 | 1) {
    if (!editor) return;
    const { selection } = editor.state;
    const image = selection.$from.nodeAfter;
    if (image?.type.name !== "image") return;
    const index = selection.$from.index();
    const parent = selection.$from.parent;
    // A list item must keep its leading paragraph before block images.
    if (parent.type.name === "listItem" && index === 1 && direction === -1)
      return;
    const adjacent = parent.maybeChild(index + direction);
    if (!adjacent) return;
    const target =
      direction < 0
        ? selection.from - adjacent.nodeSize
        : selection.from + adjacent.nodeSize;
    editor.view.dispatch(
      editor.state.tr
        .delete(selection.from, selection.from + image.nodeSize)
        .insert(target, image),
    );
    editor.view.focus();
  }
  return (
    <fieldset
      disabled={disabled || isUploading}
      className="min-w-0 rounded-xl border bg-background"
    >
      <legend className="sr-only">เครื่องมือเขียนเนื้อหา</legend>
      <MemoToolbar
        defaultFont={defaultMemoFont(content)}
        editor={editor}
        uploading={isUploading}
        onImage={() => input.current?.click()}
        onMoveImage={moveImage}
      />
      <input
        ref={input}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png,image/webp"
        aria-label="เลือกรูป"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void uploadFile(file);
        }}
      />
      <MemoLivePages
        modern={defaultMemoFont(content) === "Sarabun"}
        editor={editor}
        subject={subject}
        recipient={recipient}
        preparedByName={preparedByName}
        issuance={issuance}
        signatures={signatures}
        disabled={disabled || isUploading}
      />
      <p className="border-t p-3 text-xs text-muted-foreground">
        รูป: ลากเพื่อย้ายระหว่างย่อหน้า คลิกเพื่อปรับขนาดและจัดแนว · JPG, PNG,
        WebP ไม่เกิน 4 MB · สูงสุด {MAX_MEMO_IMAGES} รูป
      </p>
    </fieldset>
  );
}
