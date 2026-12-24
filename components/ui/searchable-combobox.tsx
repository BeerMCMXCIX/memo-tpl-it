"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

export type ComboboxOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Props = {
  id: string;
  value: string;
  options: ComboboxOption[];
  onChange: (value: string) => void;
  onBlur?: () => void;
  inputRef?: (element: HTMLInputElement | null) => void;
  placeholder?: string;
  emptyLabel?: string;
  clearLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

export function SearchableCombobox({
  id,
  value,
  options,
  onChange,
  onBlur,
  inputRef,
  placeholder = "พิมพ์เพื่อค้นหา...",
  emptyLabel = "ไม่พบรายการ",
  clearLabel,
  disabled = false,
  invalid = false,
  describedBy,
}: Props) {
  const items = [
    ...(clearLabel ? [{ value: "", label: clearLabel }] : []),
    ...options,
  ];
  const selected = items.find((item) => item.value === value) ?? null;

  return (
    <Combobox
      items={items}
      value={selected}
      disabled={disabled}
      autoHighlight
      isItemEqualToValue={(item, selectedItem) =>
        item.value === selectedItem.value
      }
      onValueChange={(item) => onChange(item?.value ?? "")}
    >
      <ComboboxInput
        ref={inputRef}
        id={id}
        placeholder={selected?.label ?? placeholder}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onBlur={onBlur}
        className="mt-2 h-11 w-full"
        showTrigger
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyLabel}</ComboboxEmpty>
        <ComboboxList>
          {(item: ComboboxOption) => (
            <ComboboxItem
              key={item.value}
              value={item}
              disabled={item.disabled}
            >
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
