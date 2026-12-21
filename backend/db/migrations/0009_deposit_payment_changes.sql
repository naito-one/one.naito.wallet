-- a deposit delays the deletion of an expired account. the app shows the deletion date, so it needs to know when a deposit changes
CREATE TRIGGER notify_payment_change
AFTER INSERT OR UPDATE OR DELETE ON deposits
FOR EACH ROW
EXECUTE FUNCTION notify_payment_change();
