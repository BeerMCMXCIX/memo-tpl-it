import type { MemoContent } from "./types";

export const MEMO_FONTS = ["Sarabun", "Trirong", "Times New Roman"] as const;
export type MemoFont = (typeof MEMO_FONTS)[number];
export const VERTICAL_ALIGNMENTS = ["top", "middle", "bottom"] as const;
export const MIN_ROW_HEIGHT = 20;
export const MAX_ROW_HEIGHT = 720;

// Store stable font names, never generated next/font class names or arbitrary CSS.
export function fontStyle(name: unknown) {
  if (name === "Sarabun") return "var(--memo-sarabun), sans-serif";
  if (name === "Trirong") return "var(--memo-trirong), serif";
  if (name === "Times New Roman") return '"Times New Roman", serif';
  return undefined;
}

export function newMemoContent(
  source: MemoContent = { type: "doc", content: [{ type: "paragraph" }] },
): MemoContent {
  return { ...source, attrs: { ...source.attrs, memoLayout: 2 } };
}

export function defaultMemoFont(content: MemoContent): MemoFont {
  return content.attrs?.memoLayout === 2 ? "Sarabun" : "Times New Roman";
}
