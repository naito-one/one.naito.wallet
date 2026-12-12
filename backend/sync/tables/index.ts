// importing each module registers its table with the sync engine
// a stream sends the registrations of its domain type in this order: a wallet's tables parents first, and the grants before the wallets, so the client holds a wallet's key when its row arrives
// the client uploads in the order of `frontend/app/sync/registry.ts`, which puts the wallets before the grants that reference them
// a new table also needs the sync columns, the triggers of `db/migrations/0001_triggers.sql`, and a client registration
import './knownUsers'
import './importTemplates'
import './seenTips'
import './walletGrants'
import './wallets'
import './accounts'
import './categories'
import './labels'
import './debts'
import './planned'
import './plannedEntries'
import './plannedLabels'
import './plannedShares'
import './records'
import './recordLabels'
import './budgets'
import './budgetLabels'
import './budgetAmounts'
