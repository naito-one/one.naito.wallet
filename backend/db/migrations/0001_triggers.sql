-- publishes the ids a statement touched on `<table>_changes`, which the sync engine listens to lazily (backend/sync/events.ts)
CREATE FUNCTION notify_table_change()
RETURNS TRIGGER AS $$
DECLARE
    ids TEXT[];
BEGIN
    SELECT array_agg(id::text) INTO ids FROM new_table;

    IF ids IS NULL THEN
        RETURN NULL;
    END IF;

    PERFORM pg_notify(
        TG_TABLE_NAME || '_changes',
        json_build_object('ids', ids, 'action', TG_OP, 'timestamp', NOW())::text
    );

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- stamps a stored row with the server's clock, whatever the client sent, so an incremental sync can compare it
CREATE FUNCTION stamp_synced_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.synced_at := clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins: an update older than the stored row is silently dropped, an accepted one is stamped like an insert
CREATE FUNCTION replace_if_newer()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.op_time > OLD.op_time THEN
        NEW.synced_at := clock_timestamp();
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- every table registered with the sync engine (backend/sync/tables/)
DO $$
DECLARE
    t TEXT;
    synced_tables TEXT[] := ARRAY[
        'known_users', 'wallet_grants',
        'wallets', 'accounts', 'categories', 'labels', 'debts',
        'planned', 'planned_entries', 'planned_labels', 'records', 'record_labels'
    ];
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
            'CREATE TRIGGER stamp_synced_at
             BEFORE INSERT ON %I
             FOR EACH ROW EXECUTE FUNCTION stamp_synced_at()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION replace_if_newer()',
            t
        );
    END LOOP;
END $$;
