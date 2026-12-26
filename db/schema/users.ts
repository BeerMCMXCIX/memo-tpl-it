import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { userRole } from "./enums";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: varchar("username", { length: 50 }).notNull().unique(),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "users_name_check",
      sql`btrim(${t.username}) <> '' AND btrim(${t.fullName}) <> ''`,
    ),
  ],
).enableRLS();

export type PublicUser = Pick<
  typeof users.$inferSelect,
  "id" | "username" | "fullName" | "role" | "isActive"
>;
