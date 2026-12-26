import "server-only";
import { sql } from "drizzle-orm";
import type { Transaction } from "@/db";
import { memoNumberCounters as counters } from "@/db/schema";

const bangkokPeriod = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Bangkok",
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
});

// Call only after locking the draft, inside the same transaction as issuance.
export async function allocateMemoNumber(tx: Transaction) {
  const issuedAt = new Date();
  const parts = bangkokPeriod.formatToParts(issuedAt);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("Missing issue period");
  const periodKey = `IN-TP-IT-${year + 543}/${month}`;
  const [counter] = await tx
    .insert(counters)
    .values({ periodKey, lastNumber: 1, updatedAt: issuedAt })
    .onConflictDoUpdate({
      target: counters.periodKey,
      set: { lastNumber: sql`${counters.lastNumber} + 1`, updatedAt: issuedAt },
    })
    .returning({ runningNumber: counters.lastNumber });
  const { runningNumber } = counter;
  const documentNumber = `${periodKey}-${String(runningNumber).padStart(3, "0")}`;
  return { issuedAt, periodKey, runningNumber, documentNumber };
}
