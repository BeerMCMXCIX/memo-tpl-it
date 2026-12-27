"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { changeMemo } from "../actions";

const labels = {
  issue: "ออกเอกสาร",
  cancel: "ยกเลิกเอกสาร",
  delete: "ลบเอกสาร",
};
const descriptions = {
  issue:
    "ระบบจะกำหนดเลขและวันที่ออกตามเวลาไทย เมื่อออกแล้วจะเปลี่ยนเลขและวันที่ไม่ได้ กรุณาตรวจเรื่อง ผู้รับ เนื้อหา และผู้ลงนามก่อนยืนยัน",
  cancel: "ระบบจะเก็บเลขเดิมไว้และไม่ใช้ซ้ำ การยกเลิกมีผลทันที",
  delete: "เอกสารจะถูกซ่อนจากรายการ ระบบยังเก็บข้อมูลและประวัติไว้",
};
type Action = keyof typeof labels;
type Props = {
  id: string;
  revision: number;
  subject: string;
  actions: Action[];
};

export function DocumentActions({ id, revision, subject, actions }: Props) {
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function submit(selected: Action, reason: string) {
    if (pending) return;
    if (selected === "cancel" && !reason.trim()) {
      setError("กรุณาระบุเหตุผลการยกเลิก");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const result = await changeMemo({
          id,
          revision,
          action: selected,
          reason,
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setAction(null);
        toast.success(
          selected === "issue"
            ? `ออกเลข ${result.documentNumber} แล้ว`
            : `${labels[selected]}แล้ว`,
        );
        router.refresh();
      } catch {
        setError("กรุณาตรวจสถานะเอกสารก่อนลองใหม่");
      }
    });
  }

  return (
    <Dialog.Root
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && !pending) setAction(null);
      }}
    >
      {actions.map((item) => (
        <Button
          key={item}
          type="button"
          disabled={pending}
          variant={item === "issue" ? "default" : "outline"}
          className={
            item === "issue"
              ? "bg-teal-700 text-white hover:bg-teal-800"
              : "text-red-700"
          }
          onClick={() => {
            setError("");
            setAction(item);
          }}
        >
          {labels[item]}
        </Button>
      ))}
      {action && (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90svh] w-[min(92vw,30rem)] -translate-1/2 space-y-4 overflow-auto rounded-xl bg-background p-6 shadow-xl">
            <Dialog.Title className="text-lg font-semibold">
              ยืนยัน{labels[action]}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              {descriptions[action]}
            </Dialog.Description>
            <p className="rounded-lg bg-muted p-3 text-sm wrap-anywhere">
              {subject}
            </p>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                submit(
                  action,
                  String(new FormData(event.currentTarget).get("reason") ?? ""),
                );
              }}
            >
              {action === "cancel" && (
                <label className="grid gap-2 text-sm">
                  เหตุผลการยกเลิก
                  <Textarea
                    name="reason"
                    maxLength={1000}
                    required
                    disabled={pending}
                  />
                </label>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Dialog.Close asChild>
                  <Button type="button" variant="outline" disabled={pending}>
                    กลับ
                  </Button>
                </Dialog.Close>
                <Button
                  type="submit"
                  variant={action === "issue" ? "default" : "destructive"}
                  disabled={pending}
                >
                  {pending ? "กำลังดำเนินการ…" : "ยืนยัน"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}
