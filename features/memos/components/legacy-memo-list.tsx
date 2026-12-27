import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ListLoading } from "@/components/feedback/list-loading";
import type { Search } from "../queries";

type Props = { drafts?: boolean; searchParams: Promise<Search> };

async function LegacyRedirect({ drafts, searchParams }: Props): Promise<never> {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (drafts) query.set("status", "DRAFT");
  else if (params.status === "ISSUED" || params.status === "CANCELLED")
    query.set("status", params.status);
  else query.set("scope", "history");

  for (const key of [
    "q",
    "creator",
    "date",
    "dateTo",
    "day",
    "month",
    "year",
    "page",
    "mine",
    "sort",
  ]) {
    const value = params[key];
    if (typeof value === "string" && value) query.set(key, value);
  }
  redirect(`/memos?${query}`);
}

export function LegacyMemoList(props: Props) {
  return (
    <Suspense fallback={<ListLoading label="กำลังเปิดหน้าเอกสาร…" />}>
      <LegacyRedirect {...props} />
    </Suspense>
  );
}
