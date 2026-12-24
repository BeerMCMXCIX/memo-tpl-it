"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { requestMemoPrint } from "../actions";

type Props = { reference?: { id: string; revision: number } };

export function MemoPrintButton({ reference }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [layoutError, setLayoutError] = useState(false);
  useEffect(() => {
    const update = () => {
      const pages = document.querySelector(".memo-pages");
      setReady(pages?.getAttribute("data-memo-ready") === "true");
      setLayoutError(pages?.getAttribute("data-memo-error") === "true");
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-memo-ready", "data-memo-error"],
    });
    return () => observer.disconnect();
  }, []);
  async function print() {
    if (pending || !ready) return;
    setPending(true);
    setError("");
    try {
      await document.fonts.ready;
      await Promise.all(
        Array.from(
          document.querySelectorAll<HTMLImageElement>(".memo-paper img"),
        ).map((img) => img.decode()),
      );
      if (reference) {
        const result = await requestMemoPrint(reference).catch(() => ({
          error: "ตรวจสอบเอกสารไม่สำเร็จ กรุณาลองใหม่",
        }));
        if (result.error) {
          setError(result.error);
          return;
        }
      }
      window.print();
    } catch {
      setError("โหลดรูปไม่ครบ กรุณาโหลดหน้าใหม่ก่อนพิมพ์");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Button onClick={print} disabled={pending || !ready}>
        {pending
          ? "กำลังเตรียมรูป…"
          : layoutError
            ? "จัดหน้าไม่สำเร็จ"
            : !ready
              ? "กำลังจัดหน้ากระดาษ…"
              : "พิมพ์ / บันทึก PDF"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
