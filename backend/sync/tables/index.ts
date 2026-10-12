// importing each module registers its table with the sync engine
// a new table also needs the sync columns, the triggers of `db/migrations/0001_triggers.sql`, and a client registration in `frontend/app/sync/registry.ts`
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
