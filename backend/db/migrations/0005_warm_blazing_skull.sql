CREATE TABLE "payrexx_token_deletions" (
	"token_id" bigint PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payrexx_transactions" (
	"id" bigint PRIMARY KEY NOT NULL,
	"handled_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "deposits" ADD COLUMN "gateway_id" bigint;