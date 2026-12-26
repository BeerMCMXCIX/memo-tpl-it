"use client";

import { useSortable } from "@dnd-kit/react/sortable";
import { ArrowLeft, ArrowRight, GripVertical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SignatureCard } from "../types";

type Props = {
  card: SignatureCard;
  index: number;
  count: number;
  disabled: boolean;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
};

export function SortableSignerCard({
  card,
  index,
  count,
  disabled,
  onMove,
  onRemove,
}: Props) {
  const { ref, handleRef } = useSortable({
    id: card.id,
    index,
    disabled: disabled || count === 1,
  });
  const label = card.name || `ช่องที่ ${index + 1}`;

  return (
    <div ref={ref} className="min-w-0 rounded-lg border bg-background p-3">
      <div className="mb-2 flex items-center gap-1 text-muted-foreground">
        <Button
          ref={handleRef}
          type="button"
          size="icon-sm"
          variant="ghost"
          className="touch-none cursor-grab active:cursor-grabbing"
          aria-label={`ลากเพื่อจัดลำดับ ${label}`}
          disabled={disabled || count === 1}
        >
          <GripVertical />
        </Button>
        <span className="mr-auto text-xs">ลำดับ {index + 1}</span>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={`เลื่อน ${label} ไปก่อนหน้า`}
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowLeft />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={`เลื่อน ${label} ไปถัดไป`}
          disabled={index === count - 1}
          onClick={() => onMove(1)}
        >
          <ArrowRight />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={`นำ ${label} ออกจาก Memo`}
          onClick={onRemove}
        >
          <X />
        </Button>
      </div>
      <p className="wrap-anywhere text-sm font-medium">
        {card.name || "ช่องว่าง"}
      </p>
      <p className="wrap-anywhere text-sm text-muted-foreground">
        {card.position}
      </p>
    </div>
  );
}
