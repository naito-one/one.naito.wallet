ALTER TABLE "wallet_access" DROP CONSTRAINT "wallet_access_user_id_wallet_id_pk";--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT uuidv4() NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "op_time" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD COLUMN "deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_access" ADD CONSTRAINT "wallet_access_user_id_wallet_id_unique" UNIQUE("user_id","wallet_id");