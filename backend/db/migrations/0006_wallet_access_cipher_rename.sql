-- Renames wallet_access's KEM ciphertext and wrapped domain key after the whitepaper's `cipher` and `ENC_DOM_KEY`

ALTER TABLE "wallet_access" RENAME COLUMN "encapsulated_key" TO "cipher";--> statement-breakpoint
ALTER TABLE "wallet_access" RENAME COLUMN "wrapped_domain_key" TO "enc_domain_key";
