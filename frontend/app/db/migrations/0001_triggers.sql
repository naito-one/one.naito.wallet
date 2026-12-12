-- 'on' while `applyRemote` applies rows received from the server
CREATE FUNCTION is_remote()
RETURNS BOOLEAN AS $$
    SELECT coalesce(current_setting('nt1.remote', true), '') = 'on'
$$ LANGUAGE sql;--> statement-breakpoint

-- stamp local writes with the local clock, truncated to milliseconds so an acknowledgement matches a JS Date exactly
CREATE FUNCTION stamp_op_time()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT is_remote() THEN
        NEW.op_time := date_trunc('milliseconds', now());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins: we drop a received row older than the stored one, so a plain upsert applies received rows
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

-- queue local writes for upload. a received row that replaces a local write has won, so we unqueue the local write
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

-- a hard delete is local only, such as forgetting a wallet, so we unqueue the row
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
        'known_users', 'import_templates', 'seen_tips', 'wallet_grants',
        'wallets', 'accounts', 'categories', 'labels', 'debts',
        'planned', 'planned_entries', 'planned_labels', 'planned_shares', 'records', 'record_labels',
        'budgets', 'budget_labels', 'budget_amounts'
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
