"use client";
import { useRef, useState } from "react";

export function useMemoImageUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const busy = useRef(false);
  async function upload(file: File): Promise<string> {
    if (busy.current) throw new Error("กรุณารอรูปก่อนหน้าอัปโหลดเสร็จ");
    busy.current = true;
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/memos/images", {
        method: "POST",
        body,
        credentials: "same-origin",
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "อัปโหลดรูปไม่สำเร็จ";
        throw new Error(message);
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("url" in result) ||
        typeof result.url !== "string" ||
        !/^\/api\/memos\/images\/[1-9]\d{0,9}$/.test(result.url)
      ) {
        throw new Error("ไม่ได้รับข้อมูลรูปจาก server");
      }
      return result.url;
    } finally {
      busy.current = false;
      setIsUploading(false);
    }
  }
  return { upload, isUploading };
}
