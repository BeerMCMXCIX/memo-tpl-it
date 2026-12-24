import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { logFailure } from "@/lib/operations";

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" }, { headers });
  } catch (error) {
    const requestId = logFailure("health.database", error);
    return Response.json({ status: "unavailable" }, {
      status: 503, headers: { ...headers, "X-Request-Id": requestId },
    });
  }
}
