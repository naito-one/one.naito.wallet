CREATE TABLE "key_rotation" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"domain_key" "bytea" NOT NULL,
	"stage" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "known_user" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;