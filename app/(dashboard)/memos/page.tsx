import { MemoList } from "@/features/memos/components/memo-list";
import type { Search } from "@/features/memos/queries";

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return <MemoList searchParams={searchParams} />;
}
