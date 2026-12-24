"use client";

import { useId } from "react";
import { arrayMove, move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { Button } from "@/components/ui/button";
import { SearchableCombobox } from "@/components/ui/searchable-combobox";
import {
  MAX_MEMO_SIGNERS,
  type MemoSigner,
  type SignatureCard,
} from "../types";
import { SignerManagerDialog } from "./signer-manager-dialog";
import { SortableSignerCard } from "./sortable-signer-card";

type Props = {
  signers: MemoSigner[];
  cards: SignatureCard[];
  disabled: boolean;
  onChange: (cards: SignatureCard[]) => void;
};

export function MemoSigners({ signers, cards, disabled, onChange }: Props) {
  const inputId = useId();
  // ร่างจากฟอร์มเดิมอาจมีช่องว่างที่ผู้ใช้เว้นไว้
  const emptyIndex = cards.findIndex((card) => !card.name && !card.position);
  const full = cards.length >= MAX_MEMO_SIGNERS && emptyIndex === -1;
  const options = signers.map(({ id, name, position }) => ({
    value: String(id),
    label: `${name} · ${position}`,
    disabled: cards.some(
      (card) => card.name === name && card.position === position,
    ),
  }));

  function addSigner(value: string) {
    const signer = signers.find((item) => String(item.id) === value);
    if (!signer || disabled || full) return;
    const card = {
      id: crypto.randomUUID(),
      name: signer.name,
      position: signer.position,
    };
    const next = cards.slice();
    next[emptyIndex === -1 ? cards.length : emptyIndex] = card;
    onChange(next);
  }

  return (
    <fieldset disabled={disabled} className="space-y-4 rounded-xl border p-5">
      <legend className="px-2 font-medium">ผู้ลงนาม · แถวละ 4 คน</legend>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-64 sm:max-w-md">
          <label htmlFor={inputId} className="text-sm font-medium">
            เพิ่มผู้ลงนาม ({cards.length}/{MAX_MEMO_SIGNERS})
          </label>
          <SearchableCombobox
            key={cards.map((card) => card.id).join(",")}
            id={inputId}
            value=""
            options={options}
            onChange={addSigner}
            disabled={disabled || full || !signers.length}
            placeholder={
              full
                ? "ครบจำนวนผู้ลงนามแล้ว"
                : signers.length
                  ? "ค้นหาชื่อหรือตำแหน่ง แล้วเลือกเพื่อเพิ่ม"
                  : "เพิ่มรายชื่อในเมนูจัดการผู้ลงนามก่อน"
            }
          />
        </div>
        <SignerManagerDialog signers={signers} disabled={disabled} />
      </div>
      {cards.length > 0 && (
        <DragDropProvider
          onDragEnd={(event) => {
            if (disabled || event.canceled) return;
            const next = move(cards, event);
            if (next.some((card, index) => card.id !== cards[index].id))
              onChange(next);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card, index) => (
              <SortableSignerCard
                key={card.id}
                card={card}
                index={index}
                count={cards.length}
                disabled={disabled}
                onMove={(offset) =>
                  onChange(arrayMove(cards, index, index + offset))
                }
                onRemove={() =>
                  onChange(cards.filter((item) => item.id !== card.id))
                }
              />
            ))}
          </div>
        </DragDropProvider>
      )}
    </fieldset>
  );
}
