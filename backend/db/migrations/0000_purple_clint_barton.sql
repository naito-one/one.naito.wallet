CREATE TABLE "account" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category" (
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
CREATE TABLE "debt" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "known_user" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"wallet_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"account_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_entry" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"planned_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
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
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "record_label" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"record_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "record_label_record_id_label_id_unique" UNIQUE("record_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "session_token_hash_unique" UNIQUE("token_hash")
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
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "wallet" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet_access" (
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
	CONSTRAINT "wallet_access_user_id_wallet_id_unique" UNIQUE("user_id","wallet_id")
);
--> statement-breakpoint
CREATE TABLE "wallet_rotation" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debt" ADD CONSTRAINT "debt_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "known_user" ADD CONSTRAINT "known_user_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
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
ALTER TABLE "record_label" ADD CONSTRAINT "record_label_record_id_record_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."record"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_label" ADD CONSTRAINT "record_label_label_id_label_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."label"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_rotation" ADD CONSTRAINT "wallet_rotation_wallet_id_wallet_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "session_user_id_index" ON "session" USING btree ("user_id");