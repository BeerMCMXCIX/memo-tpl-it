"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MemoForm } from "./memo-form";
import type { MemoSigner, MemoFormInitial } from "../types";

/**
 * Cache Components เก็บ state ของหน้าไว้หลังเปลี่ยนหน้า
 * จึงเริ่มฟอร์มใหม่เมื่อออกด้วยการยกเลิกหรือบันทึกแล้ว
 * ออกด้วยวิธีอื่น (เช่น คลิกเมนู) ยังคงข้อมูลที่กรอกค้างไว้
 */
export function NewMemoForm({
  initial,
  signers,
  preparedByName,
}: {
  initial?: MemoFormInitial;
  signers: MemoSigner[];
  preparedByName: string;
}) {
  const [formKey, setFormKey] = useState(0);
  const finished = useRef(false);

  // ทำงานตอนหน้าถูกซ่อน ฟอร์มจึงไม่กะพริบว่างก่อนเปลี่ยนหน้า
  useLayoutEffect(() => {
    return () => {
      if (!finished.current) return;
      finished.current = false;
      setFormKey((value) => value + 1);
    };
  }, []);

  return (
    <MemoForm
      key={formKey}
      initial={initial}
      signers={signers}
      preparedByName={preparedByName}
      onFinished={() => {
        finished.current = true;
      }}
    />
  );
}
