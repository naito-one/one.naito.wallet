-- the wallet a row of table `t` belongs to, found through the column naming its parent. The same paths as each registration's `wallet` in frontend/app/sync/registry.ts. Null for a row of no wallet, such as a known user
CREATE FUNCTION row_wallet(t TEXT, r JSONB)
RETURNS UUID AS $$
    SELECT CASE
        WHEN t = 'wallets' THEN (r->>'id')::uuid
        WHEN r ? 'wallet_id' THEN (r->>'wallet_id')::uuid
        WHEN r ? 'account_id' THEN (SELECT wallet_id FROM accounts WHERE id = (r->>'account_id')::uuid)
        WHEN r ? 'record_id' THEN (
            SELECT a.wallet_id FROM records x JOIN accounts a ON a.id = x.account_id WHERE x.id = (r->>'record_id')::uuid
        )
        WHEN r ? 'planned_id' THEN (
            SELECT a.wallet_id FROM planned x JOIN accounts a ON a.id = x.account_id WHERE x.id = (r->>'planned_id')::uuid
        )
        WHEN r ? 'budget_id' THEN (SELECT wallet_id FROM budgets WHERE id = (r->>'budget_id')::uuid)
    END
$$ LANGUAGE sql;--> statement-breakpoint

-- a demo wallet stays on this device, so we queue none of its rows. Its `demo_wallets` row is written before the wallet's own rows
CREATE OR REPLACE FUNCTION queue_upload()
RETURNS TRIGGER AS $$
BEGIN
    IF is_remote() THEN
        DELETE FROM sync_outbox WHERE table_name = TG_TABLE_NAME AND row_id = NEW.id;
        RETURN NULL;
    END IF;
    -- most devices hold no demo, so they skip finding the row's wallet
    IF EXISTS (SELECT 1 FROM demo_wallets) THEN
        IF EXISTS (SELECT 1 FROM demo_wallets WHERE wallet_id = row_wallet(TG_TABLE_NAME, to_jsonb(NEW))) THEN
            RETURN NULL;
        END IF;
    END IF;
    INSERT INTO sync_outbox (table_name, row_id, op_time)
    VALUES (TG_TABLE_NAME, NEW.id, NEW.op_time)
    ON CONFLICT (table_name, row_id) DO UPDATE SET op_time = EXCLUDED.op_time;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;
