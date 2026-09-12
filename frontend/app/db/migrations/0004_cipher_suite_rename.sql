-- Renames "method" to "cipher_suite" on wallet_access, matching backend/db/migrations/0005_cipher_suite_rename.sql

ALTER TABLE "wallet_access" RENAME COLUMN "method" TO "cipher_suite";
