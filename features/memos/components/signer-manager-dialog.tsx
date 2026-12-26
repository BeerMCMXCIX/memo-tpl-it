"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { Dialog } from "radix-ui";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changeMemoSigner } from "../signer-actions";
import type { MemoSigner } from "../types";

type View =
  | { action: "list" }
  | { action: "create" }
  | { action: "edit" | "delete"; signer: MemoSigner };

export function SignerManagerDialog({
  signers,
  disabled,
}: {
  signers: MemoSigner[];
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ action: "list" });
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const query = search.trim().toLowerCase();
  const visible = signers.filter(({ name, position }) =>
    `${name} ${position}`.toLowerCase().includes(query),
  );

  function show(next: View) {
    setError("");
    setView(next);
  }

  function save(fields: FormData) {
    if (view.action === "list" || pending || disabled) return;
    const name = String(fields.get("name") ?? "").trim();
    const position = String(fields.get("position") ?? "").trim();
    if (view.action !== "delete" && (!name || !position)) {
      setError("กรุณากรอกชื่อและตำแหน่งให้ครบ");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        let change: Parameters<typeof changeMemoSigner>[0];
        if (view.action === "create") {
          change = { action: "create", name, position };
        } else {
          const { id, revision } = view.signer;
          change =
            view.action === "delete"
              ? { action: "delete", id, revision }
              : { action: "edit", id, revision, name, position };
        }
        const result = await changeMemoSigner(change);
        if (result.error) {
          setError(result.error);
          return;
        }
        toast.success(
          view.action === "delete" ? "ลบรายชื่อแล้ว" : "บันทึกรายชื่อแล้ว",
        );
        setSearch("");
        show({ action: "list" });
      } catch {
        setError("เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่");
      }
    });
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        setSearch("");
        show({ action: "list" });
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={disabled}
        >
          <Users /> จัดการผู้ลงนาม
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl -translate-1/2 space-y-4 overflow-y-auto rounded-xl bg-popover p-5 text-popover-foreground shadow-lg">
          <Dialog.Title className="text-lg font-semibold">
            {view.action === "list" && "จัดการผู้ลงนาม"}
            {view.action === "create" && "เพิ่มรายชื่อผู้ลงนาม"}
            {view.action === "edit" && "แก้ไขผู้ลงนาม"}
            {view.action === "delete" && "ลบผู้ลงนามจากรายชื่อกลาง?"}
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            รายชื่อนี้ใช้ร่วมกัน การแก้ไขหรือลบจะมีผลกับการเลือกครั้งถัดไป
          </Dialog.Description>
          {view.action === "list" ? (
            <>
              <div className="flex items-center gap-2">
                <Input
                  aria-label="ค้นหาผู้ลงนาม"
                  placeholder="ค้นหาชื่อหรือตำแหน่ง"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Button
                  type="button"
                  onClick={() => show({ action: "create" })}
                >
                  <Plus /> เพิ่มรายชื่อ
                </Button>
              </div>
              <ul className="max-h-[48dvh] divide-y overflow-y-auto">
                {visible.map((signer) => (
                  <li key={signer.id} className="flex items-center gap-2 py-3">
                    <div className="min-w-0 flex-1 wrap-anywhere text-sm">
                      <p className="font-medium">{signer.name}</p>
                      <p className="text-muted-foreground">{signer.position}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`แก้ไข ${signer.name}`}
                      onClick={() => show({ action: "edit", signer })}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      aria-label={`ลบ ${signer.name}`}
                      onClick={() => show({ action: "delete", signer })}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              {!visible.length && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {signers.length ? "ไม่พบผู้ลงนาม" : "ยังไม่มีรายชื่อผู้ลงนาม"}
                </p>
              )}
              <div className="flex justify-end">
                <Dialog.Close asChild>
                  <Button type="button" variant="outline">
                    ปิด
                  </Button>
                </Dialog.Close>
              </div>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                save(new FormData(event.currentTarget));
              }}
            >
              <fieldset disabled={pending} className="space-y-4">
                {view.action === "delete" ? (
                  <p className="wrap-anywhere font-medium">
                    {view.signer.name} · {view.signer.position}
                  </p>
                ) : (
                  <>
                    <label className="block space-y-2 text-sm">
                      ชื่อผู้ลงนาม
                      <Input
                        name="name"
                        required
                        maxLength={100}
                        defaultValue={
                          view.action === "edit" ? view.signer.name : ""
                        }
                      />
                    </label>
                    <label className="block space-y-2 text-sm">
                      ตำแหน่ง
                      <Input
                        name="position"
                        required
                        maxLength={200}
                        defaultValue={
                          view.action === "edit" ? view.signer.position : ""
                        }
                      />
                    </label>
                  </>
                )}
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => show({ action: "list" })}
                  >
                    ยกเลิก
                  </Button>
                  <Button
                    type="submit"
                    variant={
                      view.action === "delete" ? "destructive" : "default"
                    }
                  >
                    {pending
                      ? "กำลังบันทึก…"
                      : view.action === "delete"
                        ? "ยืนยันลบ"
                        : "บันทึก"}
                  </Button>
                </div>
              </fieldset>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
