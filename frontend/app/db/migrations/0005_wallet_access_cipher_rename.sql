-- Renames wallet_access's KEM ciphertext and wrapped domain key, matching backend/db/migrations/0006_wallet_access_cipher_rename.sql

ALTER TABLE "wallet_access" RENAME COLUMN "encapsulated_key" TO "cipher";--> statement-breakpoint
ALTER TABLE "wallet_access" RENAME COLUMN "wrapped_domain_key" TO "enc_domain_key";
