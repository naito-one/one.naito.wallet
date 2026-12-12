-- notify `<table>_changes` with the ids a statement touched. the sync engine listens to it in backend/sync/events.ts
-- `origin` is the id of the stream that wrote the rows. The store's upsert sets it in `nt1.origin`. Null for any other write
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
        json_build_object(
            'ids', ids,
            'action', TG_OP,
            'timestamp', NOW(),
            'origin', nullif(current_setting('nt1.origin', true), '')
        )::text
    );

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- set `synced_at` to the server's clock, so an incremental sync can compare it. the client's value is ignored
CREATE FUNCTION stamp_synced_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.synced_at := clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins. we silently drop an update older than the stored row, and stamp an accepted one like an insert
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

-- true when `publishRotationFlag` in backend/wallets/wallets.service.ts set `nt1.server` for the transaction
CREATE FUNCTION is_server()
RETURNS BOOLEAN AS $$
    SELECT coalesce(current_setting('nt1.server', true), '') = 'on'
$$ LANGUAGE sql;--> statement-breakpoint

-- only the server writes `wallets.rotation_lease`, and it does so without a newer `op_time`
-- `op_time` is in the associated data of the seal, so changing it would make the stored payload impossible to decrypt
-- a server write keeps every other column as stored. a client write keeps `rotation_lease` as stored, and follows last-write-wins as usual
CREATE FUNCTION replace_wallet_if_newer()
RETURNS TRIGGER AS $$
DECLARE
    lease UUID;
BEGIN
    IF is_server() THEN
        lease := NEW.rotation_lease;
        NEW := OLD;
        NEW.rotation_lease := lease;
        NEW.synced_at := clock_timestamp();
        RETURN NEW;
    END IF;
    NEW.rotation_lease := OLD.rotation_lease;
    IF NEW.op_time > OLD.op_time THEN
        NEW.synced_at := clock_timestamp();
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- add how many bytes the rows of a statement gained or lost to the counter of their domain in `domain_storage`
-- the store's upsert names the domain in `nt1.domain`. A write outside it counts nowhere, and so does a deletion: the cleanup counts again what it deletes
-- `old_table` only exists for an update
CREATE FUNCTION count_storage()
RETURNS TRIGGER AS $$
DECLARE
    target UUID := nullif(current_setting('nt1.domain', true), '')::uuid;
    delta BIGINT;
BEGIN
    IF target IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT coalesce(sum(pg_column_size(n.*)), 0) INTO delta FROM new_table n;
    IF TG_OP = 'UPDATE' THEN
        delta := delta - (SELECT coalesce(sum(pg_column_size(o.*)), 0) FROM old_table o);
    END IF;

    IF delta <> 0 THEN
        INSERT INTO domain_storage (domain_id, bytes) VALUES (target, delta)
        ON CONFLICT (domain_id) DO UPDATE SET bytes = domain_storage.bytes + EXCLUDED.bytes;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- every table registered with the sync engine (backend/sync/tables/)
DO $$
DECLARE
    t TEXT;
    synced_tables TEXT[] := ARRAY[
        'known_users', 'import_templates', 'seen_tips', 'wallet_grants',
        'wallets', 'accounts', 'categories', 'labels', 'debts',
        'planned', 'planned_entries', 'planned_labels', 'planned_shares', 'records', 'record_labels',
        'budgets', 'budget_labels', 'budget_amounts'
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
            'CREATE TRIGGER %I_storage_insert
             AFTER INSERT ON %I
             REFERENCING NEW TABLE AS new_table
             FOR EACH STATEMENT
             EXECUTE FUNCTION count_storage()',
            t, t
        );
        EXECUTE format(
            'CREATE TRIGGER %I_storage_update
             AFTER UPDATE ON %I
             REFERENCING OLD TABLE AS old_table NEW TABLE AS new_table
             FOR EACH STATEMENT
             EXECUTE FUNCTION count_storage()',
            t, t
        );
        EXECUTE format(
            'CREATE TRIGGER stamp_synced_at
             BEFORE INSERT ON %I
             FOR EACH ROW EXECUTE FUNCTION stamp_synced_at()',
            t
        );
        -- `wallets` uses its own trigger because of the `rotation_lease` column
        EXECUTE format(
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION %I()',
            t, CASE WHEN t = 'wallets' THEN 'replace_wallet_if_newer' ELSE 'replace_if_newer' END
        );
    END LOOP;
END $$;
