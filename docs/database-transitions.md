# Database transitions

A migration must not break the release before it, so a rename or a drop takes two releases: the first stops using the column or table, and a later one removes it. The README's "Database migrations" section has the rule. This file lists what a release stopped using and a later release still has to remove.

Add an entry in the change that stops using a column or table. Read the list before cutting a release, and delete an entry in the change that removes what it names.

1. **`postfinance_transactions` and `postfinance_token_deletions`.** The release after 1.0.3 moves card and TWINT payments to Payrexx and no longer uses them. The release after that one drops them: remove `postFinanceTransactions` and `postFinanceTokenDeletions` from `backend/db/schema.ts` and generate the migration.
