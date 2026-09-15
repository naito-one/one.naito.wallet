-- set to 'on' for the length of a transaction applying rows received from the server, by `applyRemote` in app/sync/store.ts
CREATE FUNCTION is_remote()
RETURNS BOOLEAN AS $$
    SELECT coalesce(current_setting('nt1.remote', true), '') = 'on'
$$ LANGUAGE sql;--> statement-breakpoint

-- a local insert is stamped with the local clock, truncated to what a JS Date holds so an acknowledgement can match it exactly
CREATE FUNCTION stamp_op_time()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT is_remote() THEN
        NEW.op_time := date_trunc('milliseconds', now());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins for received rows: one older than the stored row is silently dropped, so they can be applied with a plain upsert
-- a local update always supersedes the version it was made on, even one stamped by a clock ahead of ours
CREATE FUNCTION replace_if_newer()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT is_remote() THEN
        NEW.op_time := greatest(date_trunc('milliseconds', now()), OLD.op_time + interval '1 millisecond');
        RETURN NEW;
    END IF;
    IF NEW.op_time > OLD.op_time THEN
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- a local write is queued for upload. a received row that replaces it has won last-write-wins, so there is nothing left to upload
CREATE FUNCTION queue_upload()
RETURNS TRIGGER AS $$
BEGIN
    IF is_remote() THEN
        DELETE FROM sync_outbox WHERE table_name = TG_TABLE_NAME AND row_id = NEW.id;
    ELSE
        INSERT INTO sync_outbox (table_name, row_id, op_time)
        VALUES (TG_TABLE_NAME, NEW.id, NEW.op_time)
        ON CONFLICT (table_name, row_id) DO UPDATE SET op_time = EXCLUDED.op_time;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- physical deletion is local only, such as forgetting a wallet, so whatever was queued for the row goes with it
CREATE FUNCTION forget_upload()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM sync_outbox WHERE table_name = TG_TABLE_NAME AND row_id = OLD.id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- every synced table (frontend/app/db/schema.ts)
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
            'CREATE TRIGGER stamp_op_time
             BEFORE INSERT ON %I
             FOR EACH ROW EXECUTE FUNCTION stamp_op_time()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION replace_if_newer()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER queue_upload
             AFTER INSERT OR UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION queue_upload()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER forget_upload
             AFTER DELETE ON %I
             FOR EACH ROW EXECUTE FUNCTION forget_upload()',
            t
        );
    END LOOP;
END $$;
