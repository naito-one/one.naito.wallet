-- notify `payment_changes` with the id of a user whose payment may have changed. `watchPayment` in backend/users/users.service.ts listens to it
CREATE FUNCTION notify_payment_change()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'users' THEN
        PERFORM pg_notify('payment_changes', json_build_object('userId', NEW.id)::text);
        RETURN NULL;
    END IF;
    -- a store subscription moves from no account to the one claiming it, and loses its account when that account is deleted
    IF TG_OP <> 'INSERT' AND OLD.user_id IS NOT NULL THEN
        PERFORM pg_notify('payment_changes', json_build_object('userId', OLD.user_id)::text);
    END IF;
    IF TG_OP <> 'DELETE' AND NEW.user_id IS NOT NULL THEN
        PERFORM pg_notify('payment_changes', json_build_object('userId', NEW.user_id)::text);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER notify_payment_change
AFTER UPDATE OF paid_until, readable_until ON users
FOR EACH ROW
WHEN (
    OLD.paid_until IS DISTINCT FROM NEW.paid_until
    OR OLD.readable_until IS DISTINCT FROM NEW.readable_until
)
EXECUTE FUNCTION notify_payment_change();--> statement-breakpoint

CREATE TRIGGER notify_payment_change
AFTER INSERT OR UPDATE OR DELETE ON store_subscriptions
FOR EACH ROW
EXECUTE FUNCTION notify_payment_change();
