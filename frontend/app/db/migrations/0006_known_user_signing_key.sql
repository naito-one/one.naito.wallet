ALTER TABLE "known_user" ADD COLUMN "signing_public_key" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "known_user" ADD COLUMN "account_suite" text NOT NULL;