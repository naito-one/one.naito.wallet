-- a user losing a wallet drops their API keys' copies of its domain key (docs/security-whitepaper.md, Section 8.4)
-- sharing the wallet again later undeletes the same grant, and must not give the old keys their copies back
CREATE FUNCTION drop_api_key_copies()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE api_key_wallets
    SET enc_domain_key = NULL
    WHERE wallet_id = NEW.wallet_id
        AND api_key_id IN (SELECT id FROM api_keys WHERE user_id = NEW.user_id);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER drop_api_key_copies
AFTER UPDATE OF deleted ON wallet_grants
FOR EACH ROW
WHEN (NEW.deleted AND NOT OLD.deleted)
EXECUTE FUNCTION drop_api_key_copies();
