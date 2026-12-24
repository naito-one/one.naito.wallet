-- every function names what it reads with the `wallet` schema, because a program sharing the database may set any search_path

-- 'on' while `applyRemote` applies rows received from the server
CREATE FUNCTION wallet.is_remote()
RETURNS BOOLEAN AS $$
    SELECT coalesce(current_setting('nt1.remote', true), '') = 'on'
$$ LANGUAGE sql;--> statement-breakpoint

-- stamp local writes with the local clock, truncated to milliseconds so an acknowledgement matches a JS Date exactly
CREATE FUNCTION wallet.stamp_op_time()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT wallet.is_remote() THEN
        NEW.op_time := date_trunc('milliseconds', now());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- last-write-wins: we drop a received row older than the stored one, so a plain upsert applies received rows
-- a local update always supersedes the version it was made on, even one stamped by a clock ahead of ours
CREATE FUNCTION wallet.replace_if_newer()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT wallet.is_remote() THEN
        NEW.op_time := greatest(date_trunc('milliseconds', now()), OLD.op_time + interval '1 millisecond');
        RETURN NEW;
    END IF;
    IF NEW.op_time > OLD.op_time THEN
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- the wallet a row of table `t` belongs to, found through the column naming its parent. The same paths as each registration's `wallet` in frontend/app/sync/registry.ts. Null for a row of no wallet, such as a known user
CREATE FUNCTION wallet.row_wallet(t TEXT, r JSONB)
RETURNS UUID AS $$
    SELECT CASE
        WHEN t = 'wallets' THEN (r->>'id')::uuid
        WHEN r ? 'wallet_id' THEN (r->>'wallet_id')::uuid
        WHEN r ? 'account_id' THEN (SELECT wallet_id FROM wallet.accounts WHERE id = (r->>'account_id')::uuid)
        WHEN r ? 'record_id' THEN (
            SELECT a.wallet_id FROM wallet.records x JOIN wallet.accounts a ON a.id = x.account_id WHERE x.id = (r->>'record_id')::uuid
        )
        WHEN r ? 'planned_id' THEN (
            SELECT a.wallet_id FROM wallet.planned x JOIN wallet.accounts a ON a.id = x.account_id WHERE x.id = (r->>'planned_id')::uuid
        )
        WHEN r ? 'budget_id' THEN (SELECT wallet_id FROM wallet.budgets WHERE id = (r->>'budget_id')::uuid)
    END
$$ LANGUAGE sql;--> statement-breakpoint

-- queue local writes for upload. a received row that replaces a local write has won, so we unqueue the local write
-- a demo wallet stays on this device, so we queue none of its rows. Its `demo_wallets` row is written before the wallet's own rows
CREATE FUNCTION wallet.queue_upload()
RETURNS TRIGGER AS $$
BEGIN
    IF wallet.is_remote() THEN
        DELETE FROM wallet.sync_outbox WHERE table_name = TG_TABLE_NAME AND row_id = NEW.id;
        RETURN NULL;
    END IF;
    -- most devices hold no demo, so they skip finding the row's wallet
    IF EXISTS (SELECT 1 FROM wallet.demo_wallets) THEN
        IF EXISTS (SELECT 1 FROM wallet.demo_wallets WHERE wallet_id = wallet.row_wallet(TG_TABLE_NAME, to_jsonb(NEW))) THEN
            RETURN NULL;
        END IF;
    END IF;
    INSERT INTO wallet.sync_outbox (table_name, row_id, op_time)
    VALUES (TG_TABLE_NAME, NEW.id, NEW.op_time)
    ON CONFLICT (table_name, row_id) DO UPDATE SET op_time = EXCLUDED.op_time;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

-- a hard delete is local only, such as forgetting a wallet, so we unqueue the row
CREATE FUNCTION wallet.forget_upload()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM wallet.sync_outbox WHERE table_name = TG_TABLE_NAME AND row_id = OLD.id;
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
             BEFORE INSERT ON wallet.%I
             FOR EACH ROW EXECUTE FUNCTION wallet.stamp_op_time()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER replace_if_newer
             BEFORE UPDATE ON wallet.%I
             FOR EACH ROW EXECUTE FUNCTION wallet.replace_if_newer()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER queue_upload
             AFTER INSERT OR UPDATE ON wallet.%I
             FOR EACH ROW EXECUTE FUNCTION wallet.queue_upload()',
            t
        );
        EXECUTE format(
            'CREATE TRIGGER forget_upload
             AFTER DELETE ON wallet.%I
             FOR EACH ROW EXECUTE FUNCTION wallet.forget_upload()',
            t
        );
    END LOOP;
END $$;
