import { Sarabun, Trirong } from "next/font/google";

const sarabun = Sarabun({
  variable: "--memo-sarabun",
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["thai", "latin"],
  preload: false,
});

const trirong = Trirong({
  variable: "--memo-trirong",
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["thai", "latin"],
  preload: false,
});

export const memoFontClasses = `${sarabun.variable} ${trirong.variable}`;
