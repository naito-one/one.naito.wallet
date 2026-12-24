CREATE TABLE "api_key_wallets" (
	"api_key_id" uuid NOT NULL,
	"wallet_id" uuid NOT NULL,
	"enc_domain_key" "bytea",
	"access_level" text NOT NULL,
	CONSTRAINT "api_key_wallets_api_key_id_wallet_id_pk" PRIMARY KEY("api_key_id","wallet_id")
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"key_hash" "bytea" NOT NULL,
	"payload" "bytea" NOT NULL,
	"cipher_suite" text NOT NULL,
	"last_used_at" timestamp with time zone,
	CONSTRAINT "api_keys_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "api_key_wallets" ADD CONSTRAINT "api_key_wallets_api_key_id_api_keys_id_fk" FOREIGN KEY ("api_key_id") REFERENCES "public"."api_keys"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_key_wallets" ADD CONSTRAINT "api_key_wallets_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "api_key_wallets_wallet_id_index" ON "api_key_wallets" USING btree ("wallet_id");--> statement-breakpoint
CREATE INDEX "api_keys_user_id_index" ON "api_keys" USING btree ("user_id");