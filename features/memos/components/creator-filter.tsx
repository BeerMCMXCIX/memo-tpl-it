export function CreatorFilter({
  authors,
  creator,
  label,
}: {
  authors: { id: number; name: string }[];
  creator?: number | "all";
  label: string;
}) {
  return (
    <label className="grid min-w-0 content-start gap-1">
      {label}
      <select
        name="creator"
        defaultValue={creator ?? "mine"}
        className="min-w-0 rounded-lg border bg-background px-2"
      >
        <option value="mine">ของฉัน</option>
        <option value="all">ทั้งหมด</option>
        {authors.map((author) => (
          <option key={author.id} value={author.id}>
            {author.name} · #{author.id}
          </option>
        ))}
      </select>
    </label>
  );
}
