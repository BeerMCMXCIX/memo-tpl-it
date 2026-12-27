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
export type MemoIssuance = { documentNumber: string; issuedAt: Date };
export type MemoFormInitial = MemoFormData & { issuance?: MemoIssuance };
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
export { formatThaiDate as formatMemoDate } from "@/lib/thai-date";

export const statusLabels = {
  DRAFT: "ฉบับร่าง",
  ISSUED: "ออกเอกสารแล้ว",
  CANCELLED: "ยกเลิกแล้ว",
} as const;
