import { z } from "zod";
import {
  MAX_ROW_HEIGHT,
  MEMO_FONTS,
  MIN_ROW_HEIGHT,
  VERTICAL_ALIGNMENTS,
} from "./format";
import type { MemoContent } from "./types";
import {
  FONT_SIZES,
  IMAGE_LIMIT_MESSAGE,
  MAX_MEMO_IMAGES,
  MAX_MEMO_SIGNERS,
} from "./types";

// Accept only the editor's supported nodes and attributes; never store arbitrary HTML.
const nodeTypes = new Set([
  "doc",
  "paragraph",
  "heading",
  "text",
  "hardBreak",
  "horizontalRule",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "image",
  "table",
  "tableRow",
  "tableCell",
  "tableHeader",
]);
const markTypes = new Set([
  "bold",
  "italic",
  "underline",
  "strike",
  "textStyle",
]);
const attrsSchema = z
  .object({
    memoLayout: z.literal(2).nullable().optional(),
    rowHeight: z
      .number()
      .int()
      .min(MIN_ROW_HEIGHT)
      .max(MAX_ROW_HEIGHT)
      .nullable()
      .optional(),
    verticalAlign: z.enum(VERTICAL_ALIGNMENTS).nullable().optional(),
    textAlign: z
      .enum(["left", "center", "right", "justify"])
      .nullable()
      .optional(),
    align: z.enum(["left", "center", "right", "justify"]).nullable().optional(),
    level: z.number().int().min(1).max(3).optional(),
    start: z.number().int().min(1).max(9999).optional(),
    type: z.string().max(20).nullable().optional(),
    src: z.string().max(2048).optional(),
    alt: z.string().max(300).nullable().optional(),
    title: z.string().max(300).nullable().optional(),
    width: z.number().min(1).max(4000).nullable().optional(),
    height: z.number().min(1).max(4000).nullable().optional(),
    colspan: z.number().int().min(1).max(20).optional(),
    rowspan: z.number().int().min(1).max(100).optional(),
    // prosemirror-tables ใช้ 0 แทน "ยังไม่กำหนด" ในเซลล์ที่รวมกัน และความกว้างที่ลากอาจเป็นทศนิยม
    colwidth: z
      .array(z.number().min(0).max(2000))
      .max(20)
      .nullable()
      .optional(),
  })
  .strict();
const markSchema = z
  .object({
    type: z.string().refine((value) => markTypes.has(value)),
    attrs: z
      .object({
        fontFamily: z.enum(MEMO_FONTS).nullable().optional(),
        fontSize: z
          .string()
          .refine((value) => FONT_SIZES.includes(value))
          .nullable()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const nodeLabels: Record<string, string> = {
  paragraph: "ย่อหน้า",
  heading: "หัวข้อ",
  text: "ข้อความ",
  image: "รูป",
  table: "ตาราง",
  tableRow: "แถวตาราง",
  tableCell: "เซลล์ตาราง",
  tableHeader: "หัวตาราง",
  bulletList: "รายการ",
  orderedList: "ลำดับเลข",
  listItem: "รายการย่อย",
};

function issuePath(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return "";
  // strict() แจ้ง key ที่ไม่รู้จักโดยไม่มี path จึงต้องระบุชื่อ key เอง
  const detail =
    issue.code === "unrecognized_keys"
      ? issue.keys.join(", ")
      : issue.path.join(".");
  return detail ? ` (${detail})` : "";
}

/** คืนสาเหตุที่เนื้อหาไม่ผ่าน หรือ null ถ้าผ่าน เพื่อให้ผู้ใช้รู้ว่าต้องแก้ส่วนไหน */
export function memoContentIssue(value: unknown): string | null {
  let count = 0;
  let images = 0;
  function visit(node: unknown, depth: number, parent?: string): string | null {
    if (++count > 6000) return "เนื้อหายาวเกินกำหนด";
    if (depth > 20) return "เนื้อหาซ้อนกันลึกเกินไป";
    if (!node || typeof node !== "object") return "โครงสร้างเนื้อหาไม่ถูกต้อง";
    const n = node as Record<string, unknown>;
    const extraKey = Object.keys(n).find(
      (key) => !["type", "attrs", "content", "text", "marks"].includes(key),
    );
    if (extraKey) return `มีข้อมูลที่ไม่รองรับ (${extraKey})`;
    if (typeof n.type !== "string" || !nodeTypes.has(n.type))
      return `ไม่รองรับเนื้อหาประเภท ${String(n.type)}`;
    if (depth === 0 ? n.type !== "doc" : n.type === "doc")
      return "โครงสร้างเนื้อหาไม่ถูกต้อง";
    const label = nodeLabels[n.type] ?? n.type;
    if (n.attrs !== undefined) {
      const attrs = attrsSchema.safeParse(n.attrs);
      if (!attrs.success)
        return `${label}มีการตั้งค่าที่ไม่รองรับ${issuePath(attrs.error)}`;
      const { memoLayout, rowHeight, verticalAlign } = attrs.data;
      if (memoLayout != null && n.type !== "doc") return "รุ่นเอกสารไม่ถูกต้อง";
      if (rowHeight != null && n.type !== "tableRow")
        return "ตำแหน่งความสูงแถวไม่ถูกต้อง";
      if (
        verticalAlign != null &&
        n.type !== "tableCell" &&
        n.type !== "tableHeader"
      )
        return "ตำแหน่งการจัดแนวตั้งไม่ถูกต้อง";
    }
    if (n.marks !== undefined) {
      const marks = z.array(markSchema).max(5).safeParse(n.marks);
      if (!marks.success)
        return `รูปแบบตัวอักษรไม่รองรับ เช่น ขนาดตัวอักษรที่ไม่อยู่ในรายการ${issuePath(marks.error)}`;
    }
    if (n.type === "text") {
      if (
        typeof n.text !== "string" ||
        n.text.length === 0 ||
        n.content !== undefined
      )
        return "ข้อความไม่ถูกต้อง";
      return n.text.length <= 100000 ? null : "ข้อความยาวเกินกำหนด";
    }
    if (n.text !== undefined) return "โครงสร้างเนื้อหาไม่ถูกต้อง";
    if (n.type === "image") {
      if (++images > MAX_MEMO_IMAGES) return IMAGE_LIMIT_MESSAGE;
      const src = (n.attrs as Record<string, unknown> | undefined)?.src;
      if (typeof src !== "string") return "รูปไม่มีที่อยู่ไฟล์";
      if (!/^\/api\/memos\/images\/[1-9]\d{0,9}$/.test(src)) {
        return "กรุณาแทรกรูปผ่านปุ่มเพิ่มรูปของระบบ";
      }
    }
    if (["image", "hardBreak", "horizontalRule"].includes(n.type))
      return n.content === undefined ? null : `${label}มีโครงสร้างไม่ถูกต้อง`;
    if (!Array.isArray(n.content))
      return n.type === "paragraph" || n.type === "heading"
        ? null
        : `${label}ว่างเปล่า`;
    if (!["paragraph", "heading"].includes(n.type) && n.content.length === 0)
      return `${label}ว่างเปล่า`;
    if (n.type === "tableRow" && n.content.length > 20)
      return "ตารางมีคอลัมน์เกิน 20 คอลัมน์";
    if (n.type === "table" && n.content.length > 100)
      return "ตารางมีแถวเกิน 100 แถว";
    if (
      n.type === "table" &&
      (parent === "tableCell" || parent === "tableHeader")
    )
      return "ไม่รองรับตารางซ้อนในตาราง";
    if (n.type === "tableRow" && parent !== "table")
      return "โครงสร้างตารางไม่ถูกต้อง";
    if (["tableCell", "tableHeader"].includes(n.type) && parent !== "tableRow")
      return "โครงสร้างตารางไม่ถูกต้อง";
    const allowed: Record<string, string[]> = {
      paragraph: ["text", "hardBreak"],
      heading: ["text", "hardBreak"],
      table: ["tableRow"],
      tableRow: ["tableCell", "tableHeader"],
      bulletList: ["listItem"],
      orderedList: ["listItem"],
    };
    for (const child of n.content) {
      const type = String(
        child && typeof child === "object"
          ? (child as Record<string, unknown>).type
          : undefined,
      );
      if (allowed[n.type] && !allowed[n.type].includes(type))
        return `${label}มี${nodeLabels[type] ?? type}อยู่ภายในซึ่งไม่รองรับ`;
      if (
        !allowed[n.type] &&
        [
          "text",
          "hardBreak",
          "tableRow",
          "tableCell",
          "tableHeader",
          "listItem",
        ].includes(type)
      )
        return `${label}มีโครงสร้างไม่ถูกต้อง`;
      const issue = visit(child, depth + 1, n.type);
      if (issue) return issue;
    }
    return null;
  }
  try {
    if (JSON.stringify(value).length > 500000) return "เนื้อหายาวเกินกำหนด";
    return visit(value, 0);
  } catch {
    return "โครงสร้างเนื้อหาไม่ถูกต้อง";
  }
}

const memoContentSchema = z.custom<MemoContent>().superRefine((value, ctx) => {
  const issue = memoContentIssue(value);
  if (issue)
    ctx.addIssue({ code: "custom", message: `เนื้อหาบันทึกไม่ได้: ${issue}` });
});

export const signerDetailsSchema = z.object({
  name: z.string().trim().min(1, "กรุณากรอกชื่อผู้ลงนาม").max(100),
  position: z.string().trim().min(1, "กรุณากรอกตำแหน่ง").max(200),
});

export const memoFormSchema = z.object({
  id: z.uuid(),
  revision: z.number().int().min(0),
  subject: z.string().trim().min(1, "กรุณากรอกเรื่อง").max(500),
  recipient: z.string().trim().min(1, "กรุณากรอกเสนอ").max(300),
  content: memoContentSchema,
  signatures: z
    .array(
      z.object({
        name: z.string().trim().max(100),
        position: z.string().trim().max(200),
      }),
    )
    .max(MAX_MEMO_SIGNERS),
  uploadedImages: z
    .array(z.string().regex(/^\/api\/memos\/images\/[1-9]\d{0,9}$/))
    .max(200)
    .default([]),
});

export function imageSources(node: MemoContent): string[] {
  return [
    ...(node.type === "image" ? [String(node.attrs?.src)] : []),
    ...(node.content ?? []).flatMap(imageSources),
  ];
}
export function hasMemoBody(node: MemoContent): boolean {
  return (
    Boolean(node.text?.trim()) ||
    node.type === "image" ||
    (node.content ?? []).some(hasMemoBody)
  );
}
