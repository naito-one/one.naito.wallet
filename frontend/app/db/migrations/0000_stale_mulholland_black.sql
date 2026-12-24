CREATE SCHEMA "wallet";
--> statement-breakpoint
CREATE TABLE "wallet"."accounts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"currency" text NOT NULL,
	"rate" numeric DEFAULT '1' NOT NULL,
	"decimals" integer DEFAULT 2 NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."budget_amounts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"budget_id" uuid NOT NULL,
	"from" timestamp with time zone NOT NULL,
	"value" numeric(38, 18) NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."budget_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"budget_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."budgets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"category_id" uuid,
	"name" text,
	"income" boolean DEFAULT false NOT NULL,
	"record_value" numeric(38, 18),
	"start_date" timestamp with time zone NOT NULL,
	"recurrence_rule" text,
	"timezone" text,
	"end_date" timestamp with time zone,
	"id_key" "bytea" NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."categories" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"category_id" uuid,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"icon" text NOT NULL,
	"key" text,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."debts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payee" text NOT NULL,
	"description" text,
	"closed" boolean DEFAULT false NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."demo_wallets" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "demo_wallets_kind_unique" UNIQUE("kind")
);
--> statement-breakpoint
CREATE TABLE "wallet"."import_templates" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid,
	"signature" text NOT NULL,
	"mapping" jsonb NOT NULL,
	"used_at" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."key_rotations" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"domain_key" "bytea" NOT NULL,
	"stage" text NOT NULL,
	"keep" jsonb NOT NULL,
	"from_local_copy" boolean DEFAULT false NOT NULL,
	"lease_id" uuid,
	"signing_public_key" "bytea" NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."key_sources" (
	"user_id" uuid NOT NULL,
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"granted_by" uuid NOT NULL,
	"cipher" "bytea" NOT NULL,
	"enc_domain_key" "bytea" NOT NULL,
	"access_level" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"cipher_suite" text NOT NULL,
	"signature" "bytea" NOT NULL,
	"grant_id" uuid NOT NULL,
	"dropped" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."known_users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"signing_public_key" "bytea" NOT NULL,
	"account_suite" text NOT NULL,
	"nickname" text NOT NULL,
	"verified_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."planned" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"to_account_id" uuid,
	"category_id" uuid NOT NULL,
	"debt_id" uuid,
	"value" numeric(38, 18) NOT NULL,
	"payee" text,
	"description" text,
	"start_date" timestamp with time zone NOT NULL,
	"recurrence_rule" text,
	"timezone" text,
	"auto_validate" boolean DEFAULT false NOT NULL,
	"id_key" "bytea" NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."planned_entries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"planned_date" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."planned_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."planned_shares" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"debt_id" uuid NOT NULL,
	"value" numeric(38, 18) NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."record_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"record_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."records" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"debt_id" uuid,
	"transfer_id" uuid,
	"share_of" uuid,
	"planned_id" uuid,
	"peer_id" uuid,
	"peer_wallet_id" uuid,
	"value" numeric(38, 18) NOT NULL,
	"payee" text,
	"description" text,
	"datetime" timestamp with time zone NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."seen_tips" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid,
	"tip" text NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."sync_cursors" (
	"stream" text PRIMARY KEY NOT NULL,
	"synced_at" timestamp with time zone NOT NULL,
	"caught_up" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."sync_outbox" (
	"table_name" text NOT NULL,
	"row_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	CONSTRAINT "sync_outbox_table_name_row_id_pk" PRIMARY KEY("table_name","row_id")
);
--> statement-breakpoint
CREATE TABLE "wallet"."sync_undecoded" (
	"table" text NOT NULL,
	"row_id" uuid NOT NULL,
	"domain" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"wire" jsonb NOT NULL,
	CONSTRAINT "sync_undecoded_table_row_id_pk" PRIMARY KEY("table","row_id")
);
--> statement-breakpoint
CREATE TABLE "wallet"."wallet_grants" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"user_id" uuid NOT NULL,
	"wallet_id" uuid NOT NULL,
	"granted_by" uuid NOT NULL,
	"cipher" "bytea" NOT NULL,
	"enc_domain_key" "bytea" NOT NULL,
	"access_level" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"cipher_suite" text NOT NULL,
	"signature" "bytea" NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."wallet_rotations" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"lease_id" uuid,
	"synced_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet"."wallets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"name" text NOT NULL,
	"currency" text NOT NULL,
	"rate" numeric DEFAULT '1' NOT NULL,
	"decimals" integer DEFAULT 2 NOT NULL,
	"id_key" "bytea" NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX "records_account_datetime_idx" ON "wallet"."records" USING btree ("account_id","datetime") WHERE NOT "wallet"."records"."deleted";