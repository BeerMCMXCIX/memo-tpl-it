CREATE TYPE "public"."memo_status" AS ENUM('DRAFT', 'ISSUED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('ADMIN', 'IT');--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" varchar(50) NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_name_check" CHECK (btrim("users"."username") <> '' AND btrim("users"."full_name") <> '')
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"attempts" integer DEFAULT 1 NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "login_attempts_count_check" CHECK ("login_attempts"."attempts" >= 0)
);
--> statement-breakpoint
ALTER TABLE "login_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_expiry_check" CHECK ("sessions"."expires_at" > "sessions"."created_at")
);
--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "memo_document_images" (
	"memo_id" uuid NOT NULL,
	"image_id" integer NOT NULL,
	CONSTRAINT "memo_document_images_memo_id_image_id_pk" PRIMARY KEY("memo_id","image_id")
);
--> statement-breakpoint
ALTER TABLE "memo_document_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "memo_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_number" varchar(50),
	"period_key" varchar(32),
	"running_number" integer,
	"subject" varchar(500) NOT NULL,
	"recipient" varchar(300) NOT NULL,
	"content" jsonb NOT NULL,
	"signatures" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"prepared_by_name" varchar(100) NOT NULL,
	"status" "memo_status" DEFAULT 'DRAFT' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_by_id" integer NOT NULL,
	"updated_by_id" integer NOT NULL,
	"issued_by_id" integer,
	"cancelled_by_id" integer,
	"deleted_by_id" integer,
	"cancellation_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"issued_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "memo_documents_document_number_unique" UNIQUE("document_number"),
	CONSTRAINT "memo_period_running_unique" UNIQUE("period_key","running_number"),
	CONSTRAINT "memo_revision_check" CHECK ("memo_documents"."revision" > 0),
	CONSTRAINT "memo_fields_check" CHECK (
      btrim("memo_documents"."subject") <> '' AND btrim("memo_documents"."recipient") <> ''
      AND btrim("memo_documents"."prepared_by_name") <> ''
      AND "memo_documents"."content" @> '{"type":"doc"}'::jsonb
      AND jsonb_typeof("memo_documents"."signatures") = 'array'
      AND jsonb_array_length("memo_documents"."signatures") <= 24
    ),
	CONSTRAINT "memo_issue_check" CHECK (
      CASE WHEN "memo_documents"."status" = 'DRAFT' THEN
        "memo_documents"."document_number" IS NULL AND "memo_documents"."period_key" IS NULL
        AND "memo_documents"."running_number" IS NULL AND "memo_documents"."issued_at" IS NULL AND "memo_documents"."issued_by_id" IS NULL
      ELSE
        "memo_documents"."document_number" IS NOT NULL AND "memo_documents"."period_key" IS NOT NULL
        AND "memo_documents"."running_number" IS NOT NULL AND "memo_documents"."running_number" > 0
        AND "memo_documents"."issued_at" IS NOT NULL AND "memo_documents"."issued_by_id" IS NOT NULL
        AND "memo_documents"."period_key" = 'IN-TP-IT-' ||
          (extract(year FROM "memo_documents"."issued_at" AT TIME ZONE 'Asia/Bangkok')::int + 543)::text ||
          '/' || to_char("memo_documents"."issued_at" AT TIME ZONE 'Asia/Bangkok', 'MM')
        AND "memo_documents"."document_number" = "memo_documents"."period_key" || '-' ||
          lpad("memo_documents"."running_number"::text, greatest(3, length("memo_documents"."running_number"::text)), '0')
      END
    ),
	CONSTRAINT "memo_cancel_check" CHECK (
      CASE WHEN "memo_documents"."status" = 'CANCELLED' THEN
        "memo_documents"."cancelled_at" IS NOT NULL AND "memo_documents"."cancelled_at" >= "memo_documents"."issued_at"
        AND "memo_documents"."cancelled_by_id" IS NOT NULL AND "memo_documents"."cancellation_reason" IS NOT NULL
        AND btrim("memo_documents"."cancellation_reason") <> ''
      ELSE
        "memo_documents"."cancelled_at" IS NULL AND "memo_documents"."cancelled_by_id" IS NULL AND "memo_documents"."cancellation_reason" IS NULL
      END
    ),
	CONSTRAINT "memo_delete_check" CHECK (
      ("memo_documents"."deleted_at" IS NULL) = ("memo_documents"."deleted_by_id" IS NULL)
      AND ("memo_documents"."deleted_at" IS NULL OR "memo_documents"."status" <> 'ISSUED')
    )
);
--> statement-breakpoint
ALTER TABLE "memo_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "memo_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"file_key" text NOT NULL,
	"mime_type" varchar(32) NOT NULL,
	"file_size" integer NOT NULL,
	"uploaded_by_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memo_images_file_key_unique" UNIQUE("file_key"),
	CONSTRAINT "memo_image_size_check" CHECK ("memo_images"."file_size" BETWEEN 1 AND 4194304),
	CONSTRAINT "memo_image_type_check" CHECK ("memo_images"."mime_type" IN ('image/jpeg','image/png','image/webp'))
);
--> statement-breakpoint
ALTER TABLE "memo_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "memo_number_counters" (
	"period_key" varchar(32) PRIMARY KEY NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memo_period_check" CHECK ("memo_number_counters"."period_key" ~ '^IN-TP-IT-[0-9]{4}/(0[1-9]|1[0-2])$'),
	CONSTRAINT "memo_counter_check" CHECK ("memo_number_counters"."last_number" >= 0)
);
--> statement-breakpoint
ALTER TABLE "memo_number_counters" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "memo_signers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"position" varchar(200) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_by_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memo_signer_fields_check" CHECK (
      "memo_signers"."revision" > 0 AND btrim("memo_signers"."name") <> '' AND btrim("memo_signers"."position") <> ''
    )
);
--> statement-breakpoint
ALTER TABLE "memo_signers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"actor_id" integer NOT NULL,
	"actor_name" varchar(100) NOT NULL,
	"actor_role" "user_role" NOT NULL,
	"action" varchar(100) NOT NULL,
	"entity_type" varchar(50) NOT NULL,
	"entity_id" text NOT NULL,
	"before_data" jsonb,
	"after_data" jsonb,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_document_images" ADD CONSTRAINT "memo_document_images_memo_id_memo_documents_id_fk" FOREIGN KEY ("memo_id") REFERENCES "public"."memo_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_document_images" ADD CONSTRAINT "memo_document_images_image_id_memo_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."memo_images"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_period_key_memo_number_counters_period_key_fk" FOREIGN KEY ("period_key") REFERENCES "public"."memo_number_counters"("period_key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_issued_by_id_users_id_fk" FOREIGN KEY ("issued_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_cancelled_by_id_users_id_fk" FOREIGN KEY ("cancelled_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_documents" ADD CONSTRAINT "memo_documents_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_images" ADD CONSTRAINT "memo_images_uploaded_by_id_users_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memo_signers" ADD CONSTRAINT "memo_signers_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "login_attempts_window_idx" ON "login_attempts" USING btree ("window_started_at");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expiry_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "memo_document_images_image_idx" ON "memo_document_images" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "memo_status_issued_idx" ON "memo_documents" USING btree ("status","issued_at");--> statement-breakpoint
CREATE INDEX "memo_creator_updated_idx" ON "memo_documents" USING btree ("created_by_id","updated_at");--> statement-breakpoint
CREATE INDEX "memo_issued_idx" ON "memo_documents" USING btree ("issued_at","id");--> statement-breakpoint
CREATE INDEX "memo_updated_idx" ON "memo_documents" USING btree ("updated_at","id");--> statement-breakpoint
CREATE INDEX "memo_image_uploader_idx" ON "memo_images" USING btree ("uploaded_by_id","created_at");--> statement-breakpoint
CREATE INDEX "memo_image_age_idx" ON "memo_images" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "memo_signers_active_unique" ON "memo_signers" USING btree (lower(btrim("name")),lower(btrim("position"))) WHERE "memo_signers"."is_active" = true;--> statement-breakpoint
CREATE INDEX "audit_entity_time_idx" ON "audit_logs" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_actor_time_idx" ON "audit_logs" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_action_time_idx" ON "audit_logs" USING btree ("action","created_at");--> statement-breakpoint
CREATE INDEX "audit_time_idx" ON "audit_logs" USING btree ("created_at");