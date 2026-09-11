CREATE TABLE "account" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"currency" text NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"category_id" uuid,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"icon" text NOT NULL,
	"key" text,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "category_wallet_id_key_unique" UNIQUE("wallet_id","key")
);
--> statement-breakpoint
CREATE TABLE "debt" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payee" text NOT NULL,
	"description" text,
	"closed" boolean DEFAULT false NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "known_user" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"fingerprint" "bytea" NOT NULL,
	"nickname" text NOT NULL,
	"verified_at" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"name" text NOT NULL,
	"value" numeric(19, 4) NOT NULL,
	"payee" text,
	"description" text,
	"start_date" timestamp with time zone NOT NULL,
	"recurrence_rule" text,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_entry" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	"dismissed" boolean DEFAULT false NOT NULL,
	"planned_date" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "planned_label_planned_id_label_id_unique" UNIQUE("planned_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"debt_id" uuid,
	"transfer_id" uuid,
	"planned_id" uuid,
	"value" numeric(19, 4) NOT NULL,
	"payee" text,
	"description" text,
	"datetime" timestamp with time zone NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "record_label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"record_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "record_label_record_id_label_id_unique" UNIQUE("record_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "wallet" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"name" text NOT NULL,
	"created" timestamp with time zone NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet_access" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"user_id" uuid NOT NULL,
	"wallet_id" uuid NOT NULL,
	"granted_by" uuid NOT NULL,
	"encapsulated_key" "bytea" NOT NULL,
	"wrapped_domain_key" "bytea" NOT NULL,
	"access_level" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"method" text NOT NULL,
	"signature" "bytea" NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "wallet_access_user_id_wallet_id_unique" UNIQUE("user_id","wallet_id")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debt" ADD CONSTRAINT "debt_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "label" ADD CONSTRAINT "label_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned" ADD CONSTRAINT "planned_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_entry" ADD CONSTRAINT "planned_entry_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_label" ADD CONSTRAINT "planned_label_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_label" ADD CONSTRAINT "planned_label_label_id_label_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."label"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_debt_id_debt_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debt"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_planned_id_planned_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_transfer_id_record_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."record"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_label" ADD CONSTRAINT "record_label_record_id_record_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."record"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_label" ADD CONSTRAINT "record_label_label_id_label_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."label"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "record_account_datetime_idx" ON "record" USING btree ("account_id","datetime") WHERE NOT "record"."deleted";