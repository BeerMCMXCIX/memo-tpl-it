import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("sessions_user_idx").on(t.userId),
    index("sessions_expiry_idx").on(t.expiresAt),
    check("sessions_expiry_check", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
).enableRLS();

// Rate limiting also applies to usernames without an account.
export const loginAttempts = pgTable(
  "login_attempts",
  {
    key: varchar("key", { length: 64 }).primaryKey(),
    attempts: integer("attempts").default(1).notNull(),
    windowStartedAt: timestamp("window_started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check("login_attempts_count_check", sql`${t.attempts} >= 0`),
    index("login_attempts_window_idx").on(t.windowStartedAt),
  ],
).enableRLS();
