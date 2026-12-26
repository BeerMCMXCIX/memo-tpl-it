import { LegacyMemoList } from "@/features/memos/components/legacy-memo-list";
import type { Search } from "@/features/memos/queries";

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return <LegacyMemoList drafts searchParams={searchParams} />;
}
