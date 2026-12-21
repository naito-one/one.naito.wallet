CREATE TABLE "demo_wallets" (
	"wallet_id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "demo_wallets_kind_unique" UNIQUE("kind")
);
