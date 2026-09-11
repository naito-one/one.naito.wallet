/**
 * Importing each module registers it with the sync engine as a side effect
 *
 * To add a table: give it the sync columns in the schema, give it the triggers from `db/migrations/0001_triggers.sql` in a new migration, create a `sync/tables/x.ts` following the pattern, then import it here
 */
import './knownUser'
import './walletAccess'
import './wallet'
import './account'
import './category'
import './label'
import './debt'
import './planned'
import './plannedEntry'
import './plannedLabel'
import './record'
import './recordLabel'
