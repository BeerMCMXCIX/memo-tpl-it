import { pgEnum } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["ADMIN", "IT"]);
export const memoStatus = pgEnum("memo_status", [
  "DRAFT",
  "ISSUED",
  "CANCELLED",
]);

export type UserRole = (typeof userRole.enumValues)[number];
export type MemoStatus = (typeof memoStatus.enumValues)[number];
