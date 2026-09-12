CREATE TABLE "sync_cursor" (
	"stream" text PRIMARY KEY NOT NULL,
	"synced_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_outbox" (
	"table_name" text NOT NULL,
	"row_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	CONSTRAINT "sync_outbox_table_name_row_id_pk" PRIMARY KEY("table_name","row_id")
);
--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "category_wallet_id_key_unique";--> statement-breakpoint
ALTER TABLE "planned_label" DROP CONSTRAINT "planned_label_planned_id_label_id_unique";--> statement-breakpoint
ALTER TABLE "record_label" DROP CONSTRAINT "record_label_record_id_label_id_unique";--> statement-breakpoint
ALTER TABLE "wallet_access" DROP CONSTRAINT "wallet_access_user_id_wallet_id_unique";--> statement-breakpoint
ALTER TABLE "account" DROP CONSTRAINT "account_wallet_id_wallet_id_fk";
--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "category_wallet_id_wallet_id_fk";
--> statement-breakpoint
ALTER TABLE "debt" DROP CONSTRAINT "debt_wallet_id_wallet_id_fk";
--> statement-breakpoint
ALTER TABLE "label" DROP CONSTRAINT "label_wallet_id_wallet_id_fk";
--> statement-breakpoint
ALTER TABLE "planned" DROP CONSTRAINT "planned_account_id_account_id_fk";
--> statement-breakpoint
ALTER TABLE "planned" DROP CONSTRAINT "planned_category_id_category_id_fk";
--> statement-breakpoint
ALTER TABLE "planned_entry" DROP CONSTRAINT "planned_entry_planned_id_planned_id_fk";
--> statement-breakpoint
ALTER TABLE "planned_label" DROP CONSTRAINT "planned_label_planned_id_planned_id_fk";
--> statement-breakpoint
ALTER TABLE "planned_label" DROP CONSTRAINT "planned_label_label_id_label_id_fk";
--> statement-breakpoint
ALTER TABLE "record" DROP CONSTRAINT "record_account_id_account_id_fk";
--> statement-breakpoint
ALTER TABLE "record" DROP CONSTRAINT "record_category_id_category_id_fk";
--> statement-breakpoint
ALTER TABLE "record" DROP CONSTRAINT "record_debt_id_debt_id_fk";
--> statement-breakpoint
ALTER TABLE "record" DROP CONSTRAINT "record_planned_id_planned_id_fk";
--> statement-breakpoint
ALTER TABLE "record_label" DROP CONSTRAINT "record_label_record_id_record_id_fk";
--> statement-breakpoint
ALTER TABLE "record_label" DROP CONSTRAINT "record_label_label_id_label_id_fk";
--> statement-breakpoint
ALTER TABLE "wallet_access" DROP CONSTRAINT "wallet_access_wallet_id_wallet_id_fk";
--> statement-breakpoint
ALTER TABLE "account" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "category" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "debt" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "known_user" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "label" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "planned" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "planned_entry" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "planned_label" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "record" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "record_label" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "wallet" ALTER COLUMN "op_time" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "wallet_access" ALTER COLUMN "op_time" SET DEFAULT now();