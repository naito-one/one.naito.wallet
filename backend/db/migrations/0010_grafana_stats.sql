-- Counts the rows of every table, for the `grafana` role to read without reading the rows themselves
CREATE FUNCTION grafana_row_counts() RETURNS TABLE (table_name text, row_count bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  FOR table_name IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1 LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', table_name) INTO row_count;
    RETURN NEXT;
  END LOOP;
END
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION grafana_row_counts() FROM PUBLIC;
--> statement-breakpoint
-- Lets the `grafana` role count the paying accounts, from the end of their web time and of their store subscriptions, and call `grafana_row_counts`
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'grafana') THEN
    GRANT SELECT (paid_until) ON users TO grafana;
    GRANT SELECT (user_id, expires_at) ON store_subscriptions TO grafana;
    GRANT EXECUTE ON FUNCTION grafana_row_counts() TO grafana;
  END IF;
END
$$;
