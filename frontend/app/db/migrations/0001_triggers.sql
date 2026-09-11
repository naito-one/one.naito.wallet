-- last-write-wins: an update older than the stored row is silently dropped, so incoming rows can be applied with a plain upsert
CREATE FUNCTION replace_if_newer()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.op_time > OLD.op_time THEN
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- every synced table (frontend/app/db/schema.ts)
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
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION replace_if_newer()',
            t
        );
    END LOOP;
END $$;
