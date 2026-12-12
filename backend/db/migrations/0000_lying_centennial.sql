CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "btcpay_invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"settled" integer NOT NULL,
	"monitoring_end" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budget_amounts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"budget_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budget_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"budget_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "budget_labels_budget_id_label_id_unique" UNIQUE("budget_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"category_id" uuid,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"category_id" uuid,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "debts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deposits" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"user_id" uuid NOT NULL,
	"transaction_id" text NOT NULL,
	"recurring_interval" integer,
	"updated_on" date DEFAULT (now() at time zone 'utc')::date NOT NULL,
	"token_id" bigint,
	"credited" boolean DEFAULT false NOT NULL,
	"next_charge_on" date,
	"charge_transaction_id" bigint,
	"invoice_id" text,
	CONSTRAINT "deposits_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "deposits_invoice_id_unique" UNIQUE("invoice_id")
);
--> statement-breakpoint
CREATE TABLE "domain_storage" (
	"domain_id" uuid PRIMARY KEY NOT NULL,
	"bytes" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_templates" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "known_users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "open_beta" (
	"id" integer PRIMARY KEY NOT NULL,
	"seats_taken" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"to_account_id" uuid,
	"category_id" uuid NOT NULL,
	"debt_id" uuid,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_entries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "planned_labels_planned_id_label_id_unique" UNIQUE("planned_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "planned_shares" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"debt_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "postfinance_token_deletions" (
	"token_id" bigint PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "postfinance_transactions" (
	"id" bigint PRIMARY KEY NOT NULL,
	"handled_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "record_labels" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"record_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "record_labels_record_id_label_id_unique" UNIQUE("record_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "records" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"debt_id" uuid,
	"transfer_id" uuid,
	"planned_id" uuid,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seen_tips" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "signup_invites" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"username" text,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "signup_invites_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "signup_invites_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "stats_active" (
	"hour" timestamp with time zone PRIMARY KEY NOT NULL,
	"sessions" integer NOT NULL,
	"accounts" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stats_failures" (
	"day" date NOT NULL,
	"source" text NOT NULL,
	"status" smallint NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "stats_failures_day_source_status_pk" PRIMARY KEY("day","source","status")
);
--> statement-breakpoint
CREATE TABLE "stats_requests" (
	"hour" timestamp with time zone NOT NULL,
	"status" smallint NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "stats_requests_hour_status_pk" PRIMARY KEY("hour","status")
);
--> statement-breakpoint
CREATE TABLE "store_cancellations" (
	"purchase_token" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"store" text NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_proofs" (
	"code" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"username" text NOT NULL,
	"salt" "bytea" NOT NULL,
	"auth_key_hash" text NOT NULL,
	"encryption_public_key" "bytea" NOT NULL,
	"signing_public_key" "bytea" NOT NULL,
	"encryption_public_key_signature" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"paid_until" timestamp with time zone,
	"storage_limit_mb" integer,
	"readable_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "wallet_grants" (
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
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_grants_user_id_wallet_id_unique" UNIQUE("user_id","wallet_id")
);
--> statement-breakpoint
CREATE TABLE "wallet_rotations" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"lease_id" uuid DEFAULT uuidv4() NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"rotation_lease" uuid,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_amounts" ADD CONSTRAINT "budget_amounts_budget_id_budgets_id_fk" FOREIGN KEY ("budget_id") REFERENCES "public"."budgets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_labels" ADD CONSTRAINT "budget_labels_budget_id_budgets_id_fk" FOREIGN KEY ("budget_id") REFERENCES "public"."budgets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_labels" ADD CONSTRAINT "budget_labels_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_templates" ADD CONSTRAINT "import_templates_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "known_users" ADD CONSTRAINT "known_users_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labels" ADD CONSTRAINT "labels_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_to_account_id_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "public"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_debt_id_debts_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_entries" ADD CONSTRAINT "planned_entries_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_labels" ADD CONSTRAINT "planned_labels_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_labels" ADD CONSTRAINT "planned_labels_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_shares" ADD CONSTRAINT "planned_shares_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_shares" ADD CONSTRAINT "planned_shares_debt_id_debts_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_labels" ADD CONSTRAINT "record_labels_record_id_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_labels" ADD CONSTRAINT "record_labels_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_debt_id_debts_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seen_tips" ADD CONSTRAINT "seen_tips_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_subscriptions" ADD CONSTRAINT "store_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_proofs" ADD CONSTRAINT "support_proofs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_grants" ADD CONSTRAINT "wallet_grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_grants" ADD CONSTRAINT "wallet_grants_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_grants" ADD CONSTRAINT "wallet_grants_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_rotations" ADD CONSTRAINT "wallet_rotations_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_wallet_id_index" ON "accounts" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "budget_amounts_budget_id_index" ON "budget_amounts" USING btree ("budget_id");--> statement-breakpoint
CREATE INDEX "budget_labels_label_id_index" ON "budget_labels" USING btree ("label_id");--> statement-breakpoint
CREATE INDEX "budgets_wallet_id_index" ON "budgets" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "budgets_category_id_index" ON "budgets" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "categories_wallet_id_index" ON "categories" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "debts_wallet_id_index" ON "debts" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "deposits_next_charge_on_index" ON "deposits" USING btree ("next_charge_on");--> statement-breakpoint
CREATE INDEX "deposits_token_id_index" ON "deposits" USING btree ("token_id");--> statement-breakpoint
CREATE INDEX "import_templates_owner_id_index" ON "import_templates" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "known_users_owner_id_index" ON "known_users" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "labels_wallet_id_index" ON "labels" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "planned_account_id_index" ON "planned" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "planned_to_account_id_index" ON "planned" USING btree ("to_account_id");--> statement-breakpoint
CREATE INDEX "planned_category_id_index" ON "planned" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "planned_debt_id_index" ON "planned" USING btree ("debt_id");--> statement-breakpoint
CREATE INDEX "planned_entries_planned_id_index" ON "planned_entries" USING btree ("planned_id");--> statement-breakpoint
CREATE INDEX "planned_labels_label_id_index" ON "planned_labels" USING btree ("label_id");--> statement-breakpoint
CREATE INDEX "planned_shares_planned_id_index" ON "planned_shares" USING btree ("planned_id");--> statement-breakpoint
CREATE INDEX "planned_shares_debt_id_index" ON "planned_shares" USING btree ("debt_id");--> statement-breakpoint
CREATE INDEX "record_labels_label_id_index" ON "record_labels" USING btree ("label_id");--> statement-breakpoint
CREATE INDEX "records_account_id_index" ON "records" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "records_category_id_index" ON "records" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "records_debt_id_index" ON "records" USING btree ("debt_id");--> statement-breakpoint
CREATE INDEX "records_planned_id_index" ON "records" USING btree ("planned_id");--> statement-breakpoint
CREATE INDEX "seen_tips_owner_id_index" ON "seen_tips" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_index" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "store_subscriptions_user_id_index" ON "store_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "store_subscriptions_expires_at_index" ON "store_subscriptions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "wallet_grants_wallet_id_index" ON "wallet_grants" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "wallet_grants_granted_by_index" ON "wallet_grants" USING btree ("granted_by");