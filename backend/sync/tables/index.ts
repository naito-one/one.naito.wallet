/**
 * Importing each module registers it with the sync engine as a side effect
 *
 * To add a table: give it the sync columns in the schema, add its name to the trigger array in the migration, create a `sync/tables/x.ts` following the pattern, then import it here
 */
import "./wallet";
import "./account";
import "./category";
