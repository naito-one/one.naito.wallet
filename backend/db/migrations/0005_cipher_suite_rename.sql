-- Renames "method"/"key_method" to "cipher_suite" everywhere it names a stored cipher suite, for a
-- consistent, self-explanatory column name across sealed rows, wallet_access grants and users.

ALTER TABLE "known_user" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "wallet" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "account" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "category" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "label" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "debt" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "planned" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "planned_entry" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "record" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "wallet_access" RENAME COLUMN "method" TO "cipher_suite";
ALTER TABLE "users" RENAME COLUMN "key_method" TO "cipher_suite";
