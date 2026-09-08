// Importing each table module registers it with the sync engine as a side
// effect (see `defineSyncTable` calls in each file). This is the single place
// that needs to list every synced table — adding a new one is: define its
// columns/trigger in the schema and migrations, add a `sync/tables/x.ts` file
// following the pattern here, and add it to this list.
import "./wallet";
import "./account";
import "./category";
