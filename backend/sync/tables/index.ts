/**
 * Importing each module registers it with the sync engine as a side effect
 *
 * To add a table: give it the sync columns in the schema, give it the triggers from `db/migrations/0001_triggers.sql` in a new migration, create a `sync/tables/x.ts` following the pattern, import it here, then register its client counterpart in frontend/app/sync/registry.ts
 */
import './knownUsers'
import './walletGrants'
import './wallets'
import './accounts'
import './categories'
import './labels'
import './debts'
import './planned'
import './plannedEntries'
import './plannedLabels'
import './records'
import './recordLabels'
