-- stamps a stored row with the server's clock, whatever the client sent, so an incremental sync can compare it
CREATE FUNCTION stamp_synced_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.synced_at := clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins: an update older than the stored row is silently dropped, an accepted one is stamped like an insert
CREATE OR REPLACE FUNCTION replace_if_newer()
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
        'known_user', 'wallet_access',
        'wallet', 'account', 'category', 'label', 'debt',
        'planned', 'planned_entry', 'planned_label', 'record', 'record_label'
    ];
BEGIN
    FOREACH t IN ARRAY synced_tables LOOP
        EXECUTE format(
            'CREATE TRIGGER stamp_synced_at
             BEFORE INSERT ON %I
             FOR EACH ROW EXECUTE FUNCTION stamp_synced_at()',
            t
        );
    END LOOP;
END $$;
