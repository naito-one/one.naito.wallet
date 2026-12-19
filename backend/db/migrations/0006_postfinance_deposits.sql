-- `token_id` and `charge_transaction_id` now hold Payrexx ids. A deposit still holding a PostFinance id in one of them would have it read as a Payrexx transaction, and a renewal could charge someone else's saved card
DELETE FROM deposits WHERE token_id IS NOT NULL OR charge_transaction_id IS NOT NULL;
