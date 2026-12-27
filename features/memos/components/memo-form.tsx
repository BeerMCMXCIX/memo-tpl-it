"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import "./draft-preview.css";
import { Dialog } from "radix-ui";
import { toast } from "sonner";
import { saveMemo } from "../actions";
import type { MemoFormInitial } from "../types";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CancelMemoDialog } from "./cancel-memo-dialog";
import { newMemoContent } from "../format";
import { MemoEditor } from "./memo-editor";
import { MemoSigners } from "./memo-signers";
import { MemoDocument } from "./memo-document";
import { MemoPrintButton } from "./memo-print-button";
import { prepareDraftPreview } from "../preview-actions";
import {
  MEMO_FROM,
  MEMO_PURPOSE,
  type MemoContent,
  type MemoSigner,
  type SignatureCard,
} from "../types";

type Draft = {
  subject: string;
  recipient: string;
  content: MemoContent;
  signatures: SignatureCard[];
};

type Props = {
  signers: MemoSigner[];
  preparedByName: string;
  initial?: MemoFormInitial;
  onFinished?: () => void;
};

export function MemoForm({
  signers,
  preparedByName,
  onFinished,
  initial,
}: Props) {
  const router = useRouter();
  const issuance = initial?.issuance;
  const id = useRef(initial?.id ?? "");
  const [data, setData] = useState<Draft>(() =>
    initial
      ? {
          subject: initial.subject,
          recipient: initial.recipient,
          content:
            initial.revision === 0
              ? newMemoContent(initial.content)
              : initial.content,
          signatures: initial.signatures.map((item, index) => ({
            ...item,
            id: String(index),
          })),
        }
      : {
          subject: "",
          recipient: "",
          signatures: [],
          content: newMemoContent(),
        },
  );
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<
    React.ComponentProps<typeof MemoDocument>["memo"] | null
  >(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update(patch: Partial<Draft>) {
    setData((value) => ({ ...value, ...patch }));
    setDirty(true);
    setError("");
  }

  function save() {
    if (pending || uploading) return;
    setError("");
    startTransition(async () => {
      try {
        if (!id.current) id.current = crypto.randomUUID();
        const result = await saveMemo({
          ...data,
          id: id.current,
          revision: initial?.revision ?? 0,
          signatures: data.signatures.map(({ name, position }) => ({
            name,
            position,
          })),
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setDirty(false);
        onFinished?.();
        toast.success(issuance ? "บันทึกการแก้ไขโดยใช้เลขเดิมแล้ว" : "บันทึกฉบับร่างแล้ว");
        router.replace(`/memos/${result.id}`);
      } catch {
        setError(
          "ไม่สามารถยืนยันการบันทึกได้ กรุณาตรวจรายการเอกสารก่อนลองอีกครั้ง",
        );
      }
    });
  }

  function openPreview() {
    if (pending || uploading) return;
    setError("");
    startTransition(async () => {
      try {
        const result = await prepareDraftPreview(
          {
            ...data,
            signatures: data.signatures.map(({ name, position }) => ({
              name,
              position,
            })),
          },
          initial?.id,
        );
        if ("error" in result) setError(result.error);
        else setPreview({ ...result.memo, ...issuance });
      } catch {
        setError(
          "เตรียมตัวอย่างไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง",
        );
      }
    });
  }

  return (
    <>
      <form
        className="min-w-0 space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <fieldset
          disabled={pending || uploading}
          className="grid gap-4 rounded-xl border p-5 sm:grid-cols-2"
        >
          <label className="space-y-2 text-sm">
            เพื่อ
            <Input value={MEMO_PURPOSE} readOnly />
          </label>
          <label className="space-y-2 text-sm">
            จาก
            <Input value={MEMO_FROM} readOnly />
          </label>
          <label className="space-y-2 text-sm">
            เรื่อง
            <Input
              required
              maxLength={500}
              value={data.subject}
              onChange={(event) => update({ subject: event.target.value })}
            />
          </label>
          <label className="space-y-2 text-sm">
            เสนอ
            <Input
              required
              maxLength={300}
              value={data.recipient}
              onChange={(event) => update({ recipient: event.target.value })}
            />
          </label>
          <p className="text-sm text-muted-foreground sm:col-span-2">
            {issuance
              ? `บันทึกทับเอกสาร ${issuance.documentNumber} โดยคงเลขและวันที่ออกเดิม บันทึกแล้วพิมพ์ใหม่ได้จากหน้ารายละเอียด`
              : "กดบันทึกร่างเพื่อตรวจทานก่อนออกเลขเอกสาร ระบบจะกำหนดเลขและวันที่เมื่อยืนยันออกเอกสาร"}
          </p>
        </fieldset>
        <MemoEditor
          issuance={issuance}
          content={data.content}
          subject={data.subject}
          recipient={data.recipient}
          signatures={data.signatures}
          preparedByName={preparedByName}
          onChange={(content) => update({ content })}
          onUploading={setUploading}
          disabled={pending}
        />
        <MemoSigners
          signers={signers}
          cards={data.signatures}
          disabled={pending || uploading}
          onChange={(signatures) => update({ signatures })}
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={pending || uploading}
            className="bg-teal-700 text-white hover:bg-teal-800"
          >
            {pending ? "กำลังดำเนินการ…" : issuance ? "บันทึกการแก้ไข" : "บันทึกร่าง"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={openPreview}
            disabled={pending || uploading}
          >
            <Printer /> {issuance ? "ดูตัวอย่างก่อนบันทึก" : "ดูตัวอย่างและพิมพ์"}
          </Button>
          <CancelMemoDialog
            dirty={dirty || Boolean(initial && !initial.revision)}
            disabled={pending || uploading}
            onCancel={() => {
              onFinished?.();
              setDirty(false);
              router.replace(
                initial?.revision ? `/memos/${initial.id}` : "/memos",
              );
            }}
          />
          {dirty && (
            <span className="text-xs text-muted-foreground">
              มีการเปลี่ยนแปลงที่ยังไม่บันทึก
            </span>
          )}
        </div>
      </form>
      <Dialog.Root
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            data-issued-preview={issuance ? "true" : undefined}
            className="memo-draft-preview fixed inset-0 z-50 overflow-auto bg-slate-100 outline-none print:static print:overflow-visible print:bg-white"
          >
            <div className="sticky top-0 z-10 mb-4 border-b bg-background print:hidden">
              <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Dialog.Title className="sr-only">
                  ตัวอย่างเอกสาร A4
                </Dialog.Title>
                <Dialog.Close asChild>
                  <Button type="button" variant="outline">
                    กลับไปแก้ไข
                  </Button>
                </Dialog.Close>
                {issuance ? (
                  <span className="text-sm text-muted-foreground">
                    บันทึกการแก้ไขก่อนพิมพ์จากหน้ารายละเอียด
                  </span>
                ) : (
                  <MemoPrintButton />
                )}
              </div>
            </div>
            {preview && <MemoDocument memo={preview} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
