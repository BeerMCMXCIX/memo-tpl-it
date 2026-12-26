import "server-only";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { publicFields, requireRole } from "@/features/auth/session";

export async function listUsers() {
  await requireRole(["ADMIN"]);
  return db.select(publicFields).from(users).orderBy(asc(users.username));
}

export async function getUserForEdit(id: string) {
  await requireRole(["ADMIN"]);
  if (!/^[1-9][0-9]{0,9}$/.test(id) || Number(id) > 2147483647) notFound();
  const [target] = await db
    .select(publicFields)
    .from(users)
    .where(eq(users.id, Number(id)));
  if (!target) notFound();
  return target;
}
