"use client";

export function CreatorFilter({
  authors,
  creator,
  mine,
}: {
  authors: { id: number; name: string }[];
  creator?: number;
  mine: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <label className="grid min-w-0 gap-1">
        ผู้สร้าง
        <select
          name="creator"
          defaultValue={creator ?? ""}
          className="min-w-0 rounded-lg border bg-background px-2"
          onChange={({ currentTarget }) => {
            const own = currentTarget.form?.elements.namedItem("mine");
            if (own instanceof HTMLInputElement) own.checked = false;
          }}
        >
          <option value="">ทุกคน</option>
          {authors.map((author) => (
            <option key={author.id} value={author.id}>
              {author.name} · #{author.id}
            </option>
          ))}
        </select>
      </label>
      <label className="flex cursor-pointer items-center gap-2">
        <input
          name="mine"
          value="1"
          type="checkbox"
          defaultChecked={mine}
          className="size-4 accent-teal-700"
          onChange={({ currentTarget }) => {
            const select = currentTarget.form?.elements.namedItem("creator");
            if (currentTarget.checked && select instanceof HTMLSelectElement)
              select.value = "";
          }}
        />
        เฉพาะเอกสารของฉัน
      </label>
    </div>
  );
}
