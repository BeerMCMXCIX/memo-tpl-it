import type { JSONContent } from "@tiptap/react";

export type MemoSignature = { name: string; position: string };
export type MemoSigner = MemoSignature & { id: number; revision: number };
export type SignatureCard = MemoSignature & { id: string };
export const MAX_MEMO_IMAGES = 30;
export const IMAGE_LIMIT_MESSAGE = `เพิ่มรูปได้สูงสุด ${MAX_MEMO_IMAGES} รูปต่อเอกสาร`;
export const MAX_MEMO_SIGNERS = 24;
export type MemoContent = JSONContent;
export type MemoFormData = {
  id: string;
  revision: number;
  subject: string;
  recipient: string;
  content: MemoContent;
  signatures: MemoSignature[];
};
export const MEMO_PURPOSE = "โปรดพิจารณาอนุมัติ";
export const MEMO_FROM = "IT";
export const FONT_SIZES = [
  "12px",
  "14px",
  "16px",
  "18px",
  "20px",
  "24px",
  "28px",
  "32px",
];
export function formatMemoDate(value: Date | string) {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    calendar: "buddhist",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export const statusLabels = {
  DRAFT: "ฉบับร่าง",
  ISSUED: "ออกเอกสารแล้ว",
  CANCELLED: "ยกเลิกแล้ว",
} as const;
