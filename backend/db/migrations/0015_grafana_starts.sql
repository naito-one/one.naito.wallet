-- Lets the `grafana` role read the starts of the app
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'grafana') THEN
    GRANT SELECT ON stats_starts TO grafana;
  END IF;
END
$$;
