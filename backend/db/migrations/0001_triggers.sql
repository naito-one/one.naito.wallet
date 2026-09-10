-- Create function that uses table name as channel (table-agnostic: works for any
-- synced table via TG_TABLE_NAME, see backend/sync/)
CREATE OR REPLACE FUNCTION notify_table_change()
RETURNS TRIGGER AS $$
DECLARE
    channel TEXT;
    payload JSON;
    ids TEXT[];
BEGIN
    channel := TG_TABLE_NAME || '_changes';

    -- Collect all IDs from the transition table
    IF TG_OP = 'INSERT' THEN
        SELECT array_agg(id::text) INTO ids FROM new_table;
    ELSIF TG_OP = 'UPDATE' THEN
        SELECT array_agg(id::text) INTO ids FROM new_table;
    END IF;

    -- Skip notification if no rows were affected
    IF ids IS NULL OR array_length(ids, 1) = 0 THEN
        RETURN NULL;
    END IF;

    -- Build payload with an array of IDs
    payload := json_build_object(
        'ids', ids,
        'action', TG_OP,
        'timestamp', NOW()
    );

    PERFORM pg_notify(channel, payload::text);

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE OR REPLACE FUNCTION replace_if_newer()
RETURNS TRIGGER AS $$
BEGIN
IF NEW.op_time > OLD.op_time THEN
    RETURN NEW;
END IF;
-- Silently ignore updates that are older than the current one
RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- Wire both functions up to every table registered with the sync engine
-- (backend/sync/tables/*.ts). Adding a new synced table means adding its name
-- to `synced_tables` below. `users` and `wallet_access` are intentionally
-- excluded: both are server-side only and have no op_time/deleted (see
-- db/schema.ts). `known_user` has op_time/deleted but is excluded too, since
-- it isn't wired into the sync engine yet -- see the TODO on it in
-- db/schema.ts.
DO $$
DECLARE
    t TEXT;
    synced_tables TEXT[] := ARRAY[
        'wallet', 'account', 'category', 'label', 'debt',
        'planned', 'planned_entry', 'planned_label', 'record', 'record_label'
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
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION replace_if_newer()',
            t
        );
    END LOOP;
END $$;
