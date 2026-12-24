"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** ออกจากหน้าจัดทำ Memo ถามยืนยันเฉพาะเมื่อมีข้อมูลที่ยังไม่บันทึก */
export function CancelMemoDialog({
  dirty,
  disabled,
  onCancel,
}: {
  dirty: boolean;
  disabled: boolean;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => (dirty ? setOpen(true) : onCancel())}
        className="cursor-pointer"
      >
        ยกเลิก
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ออกจากหน้าจัดทำ Memo</AlertDialogTitle>
            <AlertDialogDescription>
              การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป เอกสารที่บันทึกไว้ก่อนหน้านี้จะยังอยู่
              ต้องการยกเลิกใช่หรือไม่
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">กลับไปแก้ไข</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={onCancel}
            >
              ยืนยันยกเลิก
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
