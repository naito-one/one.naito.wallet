-- Wire the same triggers 0001_triggers.sql installs onto the two tables whose
-- domain is a user rather than a wallet. `known_user` and `wallet_access` are
-- now registered with the sync engine (backend/sync/tables/), so both need the
-- change notification and the last-write-wins guard. `users` remains excluded:
-- it is never synchronised and has no op_time/deleted.
DO $$
DECLARE
    t TEXT;
    synced_tables TEXT[] := ARRAY['known_user', 'wallet_access'];
BEGIN
    FOREACH t IN ARRAY synced_tables LOOP
        EXECUTE format(
            'CREATE TRIGGER %I_changes_insert
             AFTER INSERT ON %I
             REFERENCING NEW TABLE AS new_table
             FOR EACH STATEMENT
             EXECUTE FUNCTION notify_table_change()',
            t, t
        );
        EXECUTE format(
            'CREATE TRIGGER %I_changes_update
             AFTER UPDATE ON %I
             REFERENCING NEW TABLE AS new_table
             FOR EACH STATEMENT
             EXECUTE FUNCTION notify_table_change()',
            t, t
        );
        EXECUTE format(
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION replace_if_newer()',
            t
        );
    END LOOP;
END $$;
