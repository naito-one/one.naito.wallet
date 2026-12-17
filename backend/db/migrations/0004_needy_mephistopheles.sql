ALTER TABLE "store_subscriptions" DROP CONSTRAINT "store_subscriptions_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "store_subscriptions" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "store_subscriptions" ADD CONSTRAINT "store_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;