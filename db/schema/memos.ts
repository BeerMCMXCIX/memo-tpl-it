import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { MemoContent, MemoSignature } from "../../features/memos/types";
import { memoStatus } from "./enums";
import { users } from "./users";

const actor = (name: string) =>
  integer(name).references(() => users.id, { onDelete: "restrict" });
const time = (name: string) => timestamp(name, { withTimezone: true });

export const memoNumberCounters = pgTable(
  "memo_number_counters",
  {
    periodKey: varchar("period_key", { length: 32 }).primaryKey(),
    lastNumber: integer("last_number").default(0).notNull(),
    updatedAt: time("updated_at").defaultNow().notNull(),
  },
  (t) => [
    check(
      "memo_period_check",
      sql`${t.periodKey} ~ '^IN-TP-IT-[0-9]{4}/(0[1-9]|1[0-2])$'`,
    ),
    check("memo_counter_check", sql`${t.lastNumber} >= 0`),
  ],
).enableRLS();

export const memoDocuments = pgTable(
  "memo_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentNumber: varchar("document_number", { length: 50 }).unique(),
    periodKey: varchar("period_key", { length: 32 }).references(
      () => memoNumberCounters.periodKey,
      { onDelete: "restrict" },
    ),
    runningNumber: integer("running_number"),
    subject: varchar("subject", { length: 500 }).notNull(),
    recipient: varchar("recipient", { length: 300 }).notNull(),
    content: jsonb("content").$type<MemoContent>().notNull(),
    signatures: jsonb("signatures")
      .$type<MemoSignature[]>()
      .default([])
      .notNull(),
    preparedByName: varchar("prepared_by_name", { length: 100 }).notNull(),
    status: memoStatus("status").default("DRAFT").notNull(),
    revision: integer("revision").default(1).notNull(),
    createdById: actor("created_by_id").notNull(),
    updatedById: actor("updated_by_id").notNull(),
    issuedById: actor("issued_by_id"),
    cancelledById: actor("cancelled_by_id"),
    deletedById: actor("deleted_by_id"),
    cancellationReason: text("cancellation_reason"),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().notNull(),
    issuedAt: time("issued_at"),
    cancelledAt: time("cancelled_at"),
    deletedAt: time("deleted_at"),
  },
  (t) => [
    unique("memo_period_running_unique").on(t.periodKey, t.runningNumber),
    index("memo_status_issued_idx").on(t.status, t.issuedAt),
    index("memo_creator_updated_idx").on(t.createdById, t.updatedAt),
    index("memo_issued_idx").on(t.issuedAt, t.id),
    index("memo_updated_idx").on(t.updatedAt, t.id),
    check("memo_revision_check", sql`${t.revision} > 0`),
    check(
      "memo_fields_check",
      sql`
      btrim(${t.subject}) <> '' AND btrim(${t.recipient}) <> ''
      AND btrim(${t.preparedByName}) <> ''
      AND ${t.content} @> '{"type":"doc"}'::jsonb
      AND jsonb_typeof(${t.signatures}) = 'array'
      AND jsonb_array_length(${t.signatures}) <= 24
    `,
    ),
    check(
      "memo_issue_check",
      sql`
      CASE WHEN ${t.status} = 'DRAFT' THEN
        ${t.documentNumber} IS NULL AND ${t.periodKey} IS NULL
        AND ${t.runningNumber} IS NULL AND ${t.issuedAt} IS NULL AND ${t.issuedById} IS NULL
      ELSE
        ${t.documentNumber} IS NOT NULL AND ${t.periodKey} IS NOT NULL
        AND ${t.runningNumber} IS NOT NULL AND ${t.runningNumber} > 0
        AND ${t.issuedAt} IS NOT NULL AND ${t.issuedById} IS NOT NULL
        AND ${t.periodKey} = 'IN-TP-IT-' ||
          (extract(year FROM ${t.issuedAt} AT TIME ZONE 'Asia/Bangkok')::int + 543)::text ||
          '/' || to_char(${t.issuedAt} AT TIME ZONE 'Asia/Bangkok', 'MM')
        AND ${t.documentNumber} = ${t.periodKey} || '-' ||
          lpad(${t.runningNumber}::text, greatest(3, length(${t.runningNumber}::text)), '0')
      END
    `,
    ),
    check(
      "memo_cancel_check",
      sql`
      CASE WHEN ${t.status} = 'CANCELLED' THEN
        ${t.cancelledAt} IS NOT NULL AND ${t.cancelledAt} >= ${t.issuedAt}
        AND ${t.cancelledById} IS NOT NULL AND ${t.cancellationReason} IS NOT NULL
        AND btrim(${t.cancellationReason}) <> ''
      ELSE
        ${t.cancelledAt} IS NULL AND ${t.cancelledById} IS NULL AND ${t.cancellationReason} IS NULL
      END
    `,
    ),
    check(
      "memo_delete_check",
      sql`
      (${t.deletedAt} IS NULL) = (${t.deletedById} IS NULL)
      AND (${t.deletedAt} IS NULL OR ${t.status} <> 'ISSUED')
    `,
    ),
  ],
).enableRLS();

export const memoImages = pgTable(
  "memo_images",
  {
    id: serial("id").primaryKey(),
    fileKey: text("file_key").notNull().unique(),
    mimeType: varchar("mime_type", { length: 32 }).notNull(),
    fileSize: integer("file_size").notNull(),
    uploadedById: actor("uploaded_by_id").notNull(),
    createdAt: time("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("memo_image_uploader_idx").on(t.uploadedById, t.createdAt),
    index("memo_image_age_idx").on(t.createdAt),
    check("memo_image_size_check", sql`${t.fileSize} BETWEEN 1 AND 4194304`),
    check(
      "memo_image_type_check",
      sql`${t.mimeType} IN ('image/jpeg','image/png','image/webp')`,
    ),
  ],
).enableRLS();

export const memoDocumentImages = pgTable(
  "memo_document_images",
  {
    memoId: uuid("memo_id")
      .notNull()
      .references(() => memoDocuments.id, { onDelete: "cascade" }),
    imageId: integer("image_id")
      .notNull()
      .references(() => memoImages.id, { onDelete: "restrict" }),
  },
  (t) => [
    primaryKey({ columns: [t.memoId, t.imageId] }),
    index("memo_document_images_image_idx").on(t.imageId),
  ],
).enableRLS();

export const memoSigners = pgTable(
  "memo_signers",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    position: varchar("position", { length: 200 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    revision: integer("revision").default(1).notNull(),
    createdById: actor("created_by_id").notNull(),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("memo_signers_active_unique")
      .on(sql`lower(btrim(${t.name}))`, sql`lower(btrim(${t.position}))`)
      .where(sql`${t.isActive} = true`),
    check(
      "memo_signer_fields_check",
      sql`
      ${t.revision} > 0 AND btrim(${t.name}) <> '' AND btrim(${t.position}) <> ''
    `,
    ),
  ],
).enableRLS();

export type MemoDocument = typeof memoDocuments.$inferSelect;
