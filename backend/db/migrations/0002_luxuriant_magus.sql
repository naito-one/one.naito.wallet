CREATE TABLE "known_user" (
	"id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL,
	"owner_id" uuid NOT NULL,
	"payload" "bytea" NOT NULL,
	"method" text NOT NULL,
	"op_time" timestamp with time zone NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "salt" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "auth_key_hash" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "encryption_public_key" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "signing_public_key" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "encryption_public_key_signature" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "key_method" text NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "granted_by" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "encapsulated_key" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "wrapped_domain_key" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "access_level" text NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "granted_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "method" text NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "signature" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "known_user" ADD CONSTRAINT "known_user_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;